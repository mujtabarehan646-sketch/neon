/**
 * User Entity - Core domain entity for authentication
 * 
 * Represents a user in the Hermes AI Operating System.
 * Follows DDD principles with rich domain behavior.
 */

import { Entity } from '../../../shared/kernel/entity';
import { Email } from '../value-objects/email';
import { PasswordHash } from '../value-objects/password-hash';
import { UserId } from '../value-objects/user-id';
import { UserStatus } from '../value-objects/user-status';
import { UserRole } from '../value-objects/user-role';

export interface UserProps {
  id: UserId;
  email: Email;
  passwordHash: PasswordHash;
  firstName: string;
  lastName: string;
  status: UserStatus;
  role: UserRole;
  organizationId: string;
  emailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class User extends Entity<UserProps> {
  private constructor(props: UserProps) {
    super(props);
  }

  public static create(props: Omit<UserProps, 'createdAt' | 'updatedAt'>): User {
    const now = new Date();
    return new User({
      ...props,
      createdAt: now,
      updatedAt: now,
    });
  }

  public getId(): string {
    return this.props.id.getValue();
  }

  public getEmail(): string {
    return this.props.email.getValue();
  }

  public getFirstName(): string {
    return this.props.firstName;
  }

  public getLastName(): string {
    return this.props.lastName;
  }

  public getFullName(): string {
    return `${this.props.firstName} ${this.props.lastName}`.trim();
  }

  public getStatus(): string {
    return this.props.status.getValue();
  }

  public getRole(): string {
    return this.props.role.getValue();
  }

  public getOrganizationId(): string {
    return this.props.organizationId;
  }

  public isEmailVerified(): boolean {
    return this.props.emailVerified;
  }

  public getLastLoginAt(): Date | undefined {
    return this.props.lastLoginAt;
  }

  public verifyPassword(passwordHash: PasswordHash): boolean {
    return this.props.passwordHash.equals(passwordHash);
  }

  public updateLastLogin(): void {
    this.props.lastLoginAt = new Date();
    this.props.updatedAt = new Date();
  }

  public verifyEmail(): void {
    this.props.emailVerified = true;
    this.props.updatedAt = new Date();
  }

  public updateProfile(firstName: string, lastName: string): void {
    this.props.firstName = firstName;
    this.props.lastName = lastName;
    this.props.updatedAt = new Date();
  }

  public updateStatus(status: UserStatus): void {
    this.props.status = status;
    this.props.updatedAt = new Date();
  }

  public updateRole(role: UserRole): void {
    this.props.role = role;
    this.props.updatedAt = new Date();
  }

  public activate(): void {
    this.props.status = UserStatus.create('active');
    this.props.updatedAt = new Date();
  }

  public deactivate(): void {
    this.props.status = UserStatus.create('inactive');
    this.props.updatedAt = new Date();
  }

  public suspend(): void {
    this.props.status = UserStatus.create('suspended');
    this.props.updatedAt = new Date();
  }
}
