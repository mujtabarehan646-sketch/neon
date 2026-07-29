/**
 * Base class for all domain events.
 * Domain events represent significant business occurrences.
 */
export abstract class DomainEvent<TPayload = Record<string, unknown>> {
  public readonly eventId: string;
  public readonly occurredAt: Date;
  public readonly version: number;
  protected readonly payload: TPayload;
  private readonly eventType: string;

  constructor(eventType: string, payload: TPayload, eventId?: string, version: number = 1) {
    this.eventType = eventType;
    this.payload = payload;
    this.eventId = eventId ?? crypto.randomUUID();
    this.occurredAt = new Date();
    this.version = version;
  }

  /**
   * Returns the event type name for routing
   */
  public getEventType(): string {
    return this.eventType;
  }

  /**
   * Returns the event payload
   */
  public getPayload(): TPayload {
    return this.payload;
  }

  /**
   * Serialize event to JSON for storage/transmission
   */
  public toJSON(): Record<string, unknown> {
    return {
      eventId: this.eventId,
      eventType: this.eventType,
      occurredAt: this.occurredAt.toISOString(),
      version: this.version,
      payload: this.payload,
    };
  }
}
