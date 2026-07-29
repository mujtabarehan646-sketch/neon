/**
 * RabbitMQ Event Bus Implementation
 * 
 * Production-grade event bus using RabbitMQ for distributed event streaming.
 * Supports pub/sub patterns with durable queues and message persistence.
 */

import amqplib, { Channel, Connection, ConfirmChannel } from 'amqplib';
import { DomainEvent } from './domain-event';
import { EventBus, EventHandler } from './event-bus';

interface RabbitMQConfig {
  uri: string;
  exchangeName: string;
  prefetch?: number;
  reconnectInterval?: number;
}

export class RabbitMQEventBus implements EventBus {
  private connection: Connection | null = null;
  private channel: Channel | ConfirmChannel | null = null;
  private readonly config: RabbitMQConfig;
  private readonly handlers: Map<string, Set<EventHandler<any>>> = new Map();
  private isConnected: boolean = false;
  private isReconnecting: boolean = false;

  constructor(config: RabbitMQConfig) {
    this.config = {
      prefetch: 10,
      reconnectInterval: 5000,
      ...config,
    };
  }

  /**
   * Initialize connection and channel
   */
  async connect(): Promise<void> {
    try {
      this.connection = await amqplib.connect(this.config.uri);
      
      this.connection.on('error', (error) => {
        console.error('RabbitMQ connection error:', error);
        this.isConnected = false;
      });

      this.connection.on('close', () => {
        console.log('RabbitMQ connection closed');
        this.isConnected = false;
        this.attemptReconnect();
      });

      await this.setupChannel();
      this.isConnected = true;
      console.log('RabbitMQ Event Bus connected successfully');
    } catch (error) {
      console.error('Failed to connect to RabbitMQ:', error);
      throw error;
    }
  }

  /**
   * Setup channel with exchanges and queues
   */
  private async setupChannel(): Promise<void> {
    if (!this.connection) {
      throw new Error('No RabbitMQ connection available');
    }

    // Use confirm channel for guaranteed delivery
    this.channel = await this.connection.createConfirmChannel();
    
    // Set QoS prefetch limit
    await this.channel.prefetch(this.config.prefetch!);

    // Declare fanout exchange for pub/sub
    await this.channel.assertExchange(this.config.exchangeName, 'fanout', {
      durable: true,
      autoDelete: false,
    });
  }

  /**
   * Publish event to RabbitMQ exchange
   */
  async publish<T extends DomainEvent>(event: T): Promise<void> {
    if (!this.channel || !this.isConnected) {
      throw new Error('RabbitMQ not connected');
    }

    const message = JSON.stringify(event.toJSON());
    const eventType = event.getEventType();

    try {
      const published = await this.channel.publish(
        this.config.exchangeName,
        '', // Empty routing key for fanout
        Buffer.from(message),
        {
          persistent: true, // Durable message
          contentType: 'application/json',
          messageId: event.eventId,
          timestamp: Math.floor(event.occurredAt.getTime() / 1000),
          headers: {
            eventType,
            eventVersion: event.version,
          },
        },
      );

      if (!published) {
        console.warn(`Event ${eventType} not published (channel buffer full)`);
      }
    } catch (error) {
      console.error(`Failed to publish event ${eventType}:`, error);
      throw error;
    }
  }

  /**
   * Subscribe to events by creating exclusive queue bound to exchange
   */
  subscribe<T extends DomainEvent>(handler: EventHandler<T>): void {
    const eventType = handler.getEventType();

    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }

    this.handlers.get(eventType)!.add(handler);

    // Bind queue if already connected
    if (this.isConnected && this.channel) {
      this.bindQueueForEvent(eventType).catch(console.error);
    }
  }

  /**
   * Unsubscribe from events
   */
  unsubscribe<T extends DomainEvent>(handler: EventHandler<T>): void {
    const eventType = handler.getEventType();
    const handlers = this.handlers.get(eventType);

    if (handlers) {
      handlers.delete(handler);

      if (handlers.size === 0) {
        this.handlers.delete(eventType);
      }
    }
  }

  /**
   * Create and bind queue for specific event type
   */
  private async bindQueueForEvent(eventType: string): Promise<void> {
    if (!this.channel) return;

    const queueName = `hermes.${eventType}.${process.env.HOSTNAME || 'default'}`;
    
    // Declare exclusive queue per consumer
    const queue = await this.channel.assertQueue(queueName, {
      exclusive: true,
      autoDelete: true,
      durable: false,
    });

    // Bind queue to exchange
    await this.channel.bindQueue(queue.queue, this.config.exchangeName, '');

    // Consume messages
    await this.channel.consume(
      queue.queue,
      async (message) => {
        if (!message) return;

        try {
          const event = JSON.parse(message.content.toString()) as DomainEvent;
          const handlers = this.handlers.get(event.getEventType());

          if (handlers) {
            const promises = Array.from(handlers).map(h => h.handle(event));
            await Promise.all(promises);
          }

          // Acknowledge message
          this.channel!.ack(message);
        } catch (error) {
          console.error(`Error processing event:`, error);
          // Reject and requeue on error
          this.channel!.nack(message, false, true);
        }
      },
      { noAck: false },
    );
  }

  /**
   * Attempt to reconnect on connection loss
   */
  private async attemptReconnect(): Promise<void> {
    if (this.isReconnecting) return;

    this.isReconnecting = true;
    console.log(`Attempting to reconnect to RabbitMQ in ${this.config.reconnectInterval}ms`);

    setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        console.error('Reconnection failed:', error);
      } finally {
        this.isReconnecting = false;
      }
    }, this.config.reconnectInterval);
  }

  /**
   * Close connection gracefully
   */
  async disconnect(): Promise<void> {
    this.isConnected = false;

    if (this.channel) {
      await this.channel.close();
      this.channel = null;
    }

    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }

    console.log('RabbitMQ Event Bus disconnected');
  }

  /**
   * Check if connected
   */
  isReady(): boolean {
    return this.isConnected && this.channel !== null;
  }
}
