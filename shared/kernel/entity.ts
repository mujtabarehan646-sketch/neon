/**
 * Base class for all domain entities.
 * Provides common properties and methods for entity comparison.
 */
export abstract class BaseEntity {
  public readonly id: string;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(id?: string) {
    this.id = id ?? crypto.randomUUID();
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Updates the updatedAt timestamp
   */
  protected touch(): void {
    this.updatedAt = new Date();
  }

  /**
   * Compares two entities by their ID
   */
  public equals(other?: BaseEntity): boolean {
    if (!other || !(other instanceof BaseEntity)) {
      return false;
    }
    return this.id === other.id;
  }
}
