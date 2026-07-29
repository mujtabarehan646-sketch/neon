/**
 * UserId Value Object
 * 
 * Strongly typed identifier for User entities.
 */

export class UserId {
  private readonly value: string;

  private constructor(id: string) {
    this.value = id;
  }

  public static create(id: string): UserId {
    if (!id || typeof id !== 'string') {
      throw new Error('Invalid user ID');
    }

    return new UserId(id);
  }

  public static generate(): UserId {
    const uuid = crypto.randomUUID();
    return new UserId(uuid);
  }

  public getValue(): string {
    return this.value;
  }

  public equals(other: UserId): boolean {
    return this.value === other.value;
  }
}
