/**
 * UserStatus Value Object
 * 
 * Represents the status of a user account.
 */

export type UserStatusValue = 'active' | 'inactive' | 'suspended' | 'pending';

export class UserStatus {
  private readonly value: UserStatusValue;

  private constructor(value: UserStatusValue) {
    this.value = value;
  }

  public static create(value: UserStatusValue): UserStatus {
    const validValues: UserStatusValue[] = ['active', 'inactive', 'suspended', 'pending'];
    
    if (!validValues.includes(value)) {
      throw new Error(`Invalid user status: ${value}`);
    }

    return new UserStatus(value);
  }

  public static active(): UserStatus {
    return new UserStatus('active');
  }

  public static inactive(): UserStatus {
    return new UserStatus('inactive');
  }

  public static suspended(): UserStatus {
    return new UserStatus('suspended');
  }

  public static pending(): UserStatus {
    return new UserStatus('pending');
  }

  public getValue(): UserStatusValue {
    return this.value;
  }

  public isActive(): boolean {
    return this.value === 'active';
  }

  public equals(other: UserStatus): boolean {
    return this.value === other.value;
  }
}
