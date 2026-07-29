/**
 * Event Bus Interface
 * 
 * Abstraction for publishing and subscribing to domain events.
 * Implemented by infrastructure layer (e.g., RabbitMQ, Redis, in-memory).
 */

import { DomainEvent } from './domain-event';

export interface EventHandler<T extends DomainEvent> {
  handle(event: T): Promise<void>;
  getEventType(): string;
}

export interface EventBus {
  publish<T extends DomainEvent>(event: T): Promise<void>;
  subscribe<T extends DomainEvent>(handler: EventHandler<T>): void;
  unsubscribe<T extends DomainEvent>(handler: EventHandler<T>): void;
}
