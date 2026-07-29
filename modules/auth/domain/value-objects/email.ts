/**
 * Email Value Object
 * 
 * Ensures email validity and provides email-related operations.
 * Immutable by design.
 */

export class Email {
  private readonly value: string;

  private constructor(email: string) {
    this.value = email.toLowerCase().trim();
  }

  public static create(email: string): Email {
    const trimmed = email.toLowerCase().trim();
    
    if (!this.isValid(trimmed)) {
      throw new Error(`Invalid email format: ${email}`);
    }

    return new Email(trimmed);
  }

  private static isValid(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 254;
  }

  public getValue(): string {
    return this.value;
  }

  public equals(other: Email): boolean {
    return this.value === other.value;
  }

  public toString(): string {
    return this.value;
  }
}
