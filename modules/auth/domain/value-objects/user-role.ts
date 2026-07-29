/**
 * UserRole Value Object
 * 
 * Represents the role of a user within an organization.
 * Follows RBAC principles.
 */

export type UserRoleValue = 'owner' | 'admin' | 'member' | 'viewer';

export class UserRole {
  private readonly value: UserRoleValue;
  private static readonly permissions: Record<UserRoleValue, string[]> = {
    owner: ['*'],
    admin: [
      'users:read',
      'users:write',
      'organizations:read',
      'organizations:write',
      'agents:read',
      'agents:write',
      'tasks:read',
      'tasks:write',
    ],
    member: [
      'users:read',
      'organizations:read',
      'agents:read',
      'agents:write',
      'tasks:read',
      'tasks:write',
    ],
    viewer: ['users:read', 'organizations:read', 'agents:read', 'tasks:read'],
  };

  private constructor(value: UserRoleValue) {
    this.value = value;
  }

  public static create(value: UserRoleValue): UserRole {
    const validValues: UserRoleValue[] = ['owner', 'admin', 'member', 'viewer'];

    if (!validValues.includes(value)) {
      throw new Error(`Invalid user role: ${value}`);
    }

    return new UserRole(value);
  }

  public static owner(): UserRole {
    return new UserRole('owner');
  }

  public static admin(): UserRole {
    return new UserRole('admin');
  }

  public static member(): UserRole {
    return new UserRole('member');
  }

  public static viewer(): UserRole {
    return new UserRole('viewer');
  }

  public getValue(): UserRoleValue {
    return this.value;
  }

  public hasPermission(permission: string): boolean {
    const rolePermissions = UserRole.permissions[this.value];
    return rolePermissions.includes('*') || rolePermissions.includes(permission);
  }

  public getPermissions(): string[] {
    return UserRole.permissions[this.value];
  }

  public equals(other: UserRole): boolean {
    return this.value === other.value;
  }

  public isOwner(): boolean {
    return this.value === 'owner';
  }

  public isAdmin(): boolean {
    return this.value === 'admin';
  }
}
