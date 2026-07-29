/**
 * In-Memory Event Bus Implementation
 * 
 * Simple event bus for development and testing.
 * For production, use RabbitMQEventBus or RedisEventBus.
 */

import { DomainEvent } from './domain-event';
import { EventBus, EventHandler } from './event-bus';

export class InMemoryEventBus implements EventBus {
  private readonly handlers: Map<string, Set<EventHandler<any>>> = new Map();
  private readonly eventQueue: DomainEvent[] = [];
  private isProcessing: boolean = false;

  /**
   * Publish an event to all registered handlers
   */
  async publish<T extends DomainEvent>(event: T): Promise<void> {
    this.eventQueue.push(event);
    
    // Process queue if not already processing
    if (!this.isProcessing) {
      await this.processQueue();
    }
  }

  /**
   * Subscribe to events of a specific type
   */
  subscribe<T extends DomainEvent>(handler: EventHandler<T>): void {
    const eventType = handler.getEventType();
    
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }
    
    this.handlers.get(eventType)!.add(handler);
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
   * Process all queued events
   */
  private async processQueue(): Promise<void> {
    this.isProcessing = true;

    try {
      while (this.eventQueue.length > 0) {
        const event = this.eventQueue.shift()!;
        const handlers = this.handlers.get(event.getEventType());

        if (handlers) {
          // Execute all handlers in parallel
          const promises = Array.from(handlers).map(handler => 
            handler.handle(event).catch(error => {
              console.error(`Error handling event ${event.getEventType()}:`, error);
            })
          );
          
          await Promise.all(promises);
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Get number of pending events in queue
   */
  getPendingCount(): number {
    return this.eventQueue.length;
  }

  /**
   * Clear all handlers (useful for testing)
   */
  clearHandlers(): void {
    this.handlers.clear();
  }

  /**
   * Clear event queue (useful for testing)
   */
  clearQueue(): void {
    this.eventQueue.length = 0;
  }
}
