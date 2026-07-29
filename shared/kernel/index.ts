/**
 * Hermes AI OS - Shared Kernel
 * 
 * Core types, interfaces, and utilities used across all modules.
 * This is the most fundamental layer with no dependencies on other modules.
 */

// Domain Events
export { DomainEvent } from './domain-event';
export { DomainEventHandler } from './domain-event-handler';
export { EventBus, EventHandler } from './event-bus';

// Entities
export { Entity } from './entity';

// Utilities
export { generateId } from './id-generator';
export { Result } from './result';
export { Either, Left, Right } from './either';

// Types
export type { UUID, Timestamp, EntityId } from './types';
