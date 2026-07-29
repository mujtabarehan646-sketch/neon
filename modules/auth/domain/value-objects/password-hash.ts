/**
 * PasswordHash Value Object
 * 
 * Represents a securely hashed password.
 * The actual hashing is done by infrastructure services.
 */

export class PasswordHash {
  private readonly value: string;

  private constructor(hash: string) {
    this.value = hash;
  }

  public static create(hash: string): PasswordHash {
    if (!hash || hash.length < 10) {
      throw new Error('Invalid password hash');
    }

    return new PasswordHash(hash);
  }

  public getValue(): string {
    return this.value;
  }

  public equals(other: PasswordHash): boolean {
    return this.value === other.value;
  }
}
