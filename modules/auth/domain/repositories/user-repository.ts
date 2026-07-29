/**
 * UserRepository Interface
 * 
 * Defines the contract for user persistence operations.
 * Implemented by infrastructure layer.
 */

import { User } from '../entities/user';
import { Email } from '../value-objects/email';
import { UserId } from '../value-objects/user-id';

export interface UserRepository {
  findById(id: UserId): Promise<User | null>;
  findByEmail(email: Email): Promise<User | null>;
  findByOrganizationId(organizationId: string): Promise<User[]>;
  save(user: User): Promise<void>;
  update(user: User): Promise<void>;
  delete(id: UserId): Promise<void>;
  existsByEmail(email: Email): Promise<boolean>;
  countByOrganizationId(organizationId: string): Promise<number>;
}
