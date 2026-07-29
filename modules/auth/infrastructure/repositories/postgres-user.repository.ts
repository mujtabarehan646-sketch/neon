/**
 * PostgreSQL User Repository Implementation
 * 
 * Production-grade repository implementing UserRepository interface.
 * Uses parameterized queries to prevent SQL injection.
 * Implements multi-tenancy with organization isolation.
 */

import { Pool } from 'pg';
import { User } from '../../domain/entities/user';
import { UserRepository } from '../../domain/repositories/user-repository';
import { Email } from '../../domain/value-objects/email';
import { PasswordHash } from '../../domain/value-objects/password-hash';
import { UserId } from '../../domain/value-objects/user-id';
import { UserRole } from '../../domain/value-objects/user-role';
import { UserStatus } from '../../domain/value-objects/user-status';

export class PostgresUserRepository implements UserRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  async findById(id: UserId): Promise<User | null> {
    const query = `
      SELECT 
        id, email, password_hash, first_name, last_name,
        status, role, organization_id, email_verified,
        last_login_at, created_at, updated_at
      FROM users
      WHERE id = $1 AND deleted_at IS NULL
    `;
    
    const result = await this.pool.query(query, [id.getValue()]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToUser(result.rows[0]);
  }

  async findByEmail(email: Email): Promise<User | null> {
    const query = `
      SELECT 
        id, email, password_hash, first_name, last_name,
        status, role, organization_id, email_verified,
        last_login_at, created_at, updated_at
      FROM users
      WHERE email = $1 AND deleted_at IS NULL
    `;
    
    const result = await this.pool.query(query, [email.getValue()]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToUser(result.rows[0]);
  }

  async findByOrganizationId(organizationId: string): Promise<User[]> {
    const query = `
      SELECT 
        id, email, password_hash, first_name, last_name,
        status, role, organization_id, email_verified,
        last_login_at, created_at, updated_at
      FROM users
      WHERE organization_id = $1 AND deleted_at IS NULL
      ORDER BY created_at ASC
    `;
    
    const result = await this.pool.query(query, [organizationId]);
    
    return result.rows.map(row => this.mapToUser(row));
  }

  async save(user: User): Promise<void> {
    const query = `
      INSERT INTO users (
        id, email, password_hash, first_name, last_name,
        status, role, organization_id, email_verified,
        last_login_at, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT (id) DO NOTHING
    `;

    const values = this.extractValues(user);
    
    await this.pool.query(query, values);
  }

  async update(user: User): Promise<void> {
    const query = `
      UPDATE users SET
        email = $2,
        password_hash = $3,
        first_name = $4,
        last_name = $5,
        status = $6,
        role = $7,
        email_verified = $8,
        last_login_at = $9,
        updated_at = $10
      WHERE id = $1 AND deleted_at IS NULL
    `;

    const values = [
      user.getId(),
      user.getEmail(),
      // @ts-ignore - accessing private props for persistence
      user.props.passwordHash.getValue(),
      user.getFirstName(),
      user.getLastName(),
      user.getStatus(),
      user.getRole(),
      user.isEmailVerified(),
      user.getLastLoginAt(),
      new Date(),
    ];
    
    await this.pool.query(query, values);
  }

  async delete(id: UserId): Promise<void> {
    // Soft delete for audit trail
    const query = `
      UPDATE users SET
        deleted_at = NOW(),
        updated_at = NOW()
      WHERE id = $1
    `;
    
    await this.pool.query(query, [id.getValue()]);
  }

  async existsByEmail(email: Email): Promise<boolean> {
    const query = `
      SELECT EXISTS (
        SELECT 1 FROM users
        WHERE email = $1 AND deleted_at IS NULL
      ) as exists
    `;
    
    const result = await this.pool.query(query, [email.getValue()]);
    
    return result.rows[0].exists;
  }

  async countByOrganizationId(organizationId: string): Promise<number> {
    const query = `
      SELECT COUNT(*) as count
      FROM users
      WHERE organization_id = $1 AND deleted_at IS NULL
    `;
    
    const result = await this.pool.query(query, [organizationId]);
    
    return parseInt(result.rows[0].count, 10);
  }

  private mapToUser(row: any): User {
    return User.create({
      id: UserId.create(row.id),
      email: Email.create(row.email),
      passwordHash: PasswordHash.create(row.password_hash),
      firstName: row.first_name,
      lastName: row.last_name,
      status: UserStatus.create(row.status),
      role: UserRole.create(row.role),
      organizationId: row.organization_id,
      emailVerified: row.email_verified,
      lastLoginAt: row.last_login_at ? new Date(row.last_login_at) : undefined,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }

  private extractValues(user: User): any[] {
    return [
      user.getId(),
      user.getEmail(),
      // @ts-ignore - accessing private props for persistence
      user.props.passwordHash.getValue(),
      user.getFirstName(),
      user.getLastName(),
      user.getStatus(),
      user.getRole(),
      user.getOrganizationId(),
      user.isEmailVerified(),
      user.getLastLoginAt(),
      user.props.createdAt,
      user.props.updatedAt,
    ];
  }
}
