import { DomainEvent } from './domain-event';

/**
 * Interface for domain event handlers.
 * Each handler processes a specific type of domain event.
 */
export interface DomainEventHandler<T extends DomainEvent> {
  /**
   * The event type this handler subscribes to
   */
  readonly eventType: string;

  /**
   * Handle the domain event
   */
  handle(event: T): Promise<void>;
}

/**
 * Decorator for registering event handlers
 */
export function HandlesEvent<T extends DomainEvent>(eventType: string) {
  return function (constructor: new (...args: unknown[]) => DomainEventHandler<T>) {
    // Registration logic would go here in a real implementation
    return constructor;
  };
}
