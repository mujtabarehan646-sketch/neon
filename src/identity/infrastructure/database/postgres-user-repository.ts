import { Injectable, Inject } from '@nestjs/common';
import { Pool, QueryResult } from 'pg';
import { User } from '../../domain/entities/user';
import { UserRepository } from '../../domain/ports/user-repository';
import { Email } from '../../domain/value-objects/email';
import { UserId } from '../../domain/value-objects/user-id';

@Injectable()
export class PostgresUserRepository implements UserRepository {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  async findById(id: string): Promise<User | null> {
    const query = `
      SELECT id, email, password_hash, role, tenant_id, 
             created_at, updated_at, last_login_at, is_active
      FROM users 
      WHERE id = $1 AND is_active = true
    `;
    
    const result: QueryResult = await this.pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToUser(result.rows[0]);
  }

  async findByEmail(email: string): Promise<User | null> {
    const query = `
      SELECT id, email, password_hash, role, tenant_id, 
             created_at, updated_at, last_login_at, is_active
      FROM users 
      WHERE email = $1 AND is_active = true
    `;
    
    const result: QueryResult = await this.pool.query(query, [email.toLowerCase()]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToUser(result.rows[0]);
  }

  async save(user: User): Promise<void> {
    const query = `
      INSERT INTO users (id, email, password_hash, role, tenant_id, created_at, updated_at, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (id) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        role = EXCLUDED.role,
        updated_at = EXCLUDED.updated_at,
        last_login_at = COALESCE(EXCLUDED.last_login_at, users.last_login_at)
    `;

    await this.pool.query(query, [
      user.id.value,
      user.email.value,
      user.passwordHash.value,
      user.role,
      user.tenantId,
      user.createdAt,
      user.updatedAt,
      user.isActive,
    ]);
  }

  async updateLastLogin(userId: string): Promise<void> {
    const query = `
      UPDATE users 
      SET last_login_at = NOW(), updated_at = NOW()
      WHERE id = $1
    `;
    
    await this.pool.query(query, [userId]);
  }

  async delete(userId: string): Promise<void> {
    const query = `
      UPDATE users 
      SET is_active = false, updated_at = NOW()
      WHERE id = $1
    `;
    
    await this.pool.query(query, [userId]);
  }

  private mapToUser(row: any): User {
    return new User(
      new UserId(row.id),
      new Email(row.email),
      row.password_hash,
      row.role,
      row.tenant_id,
      new Date(row.created_at),
      new Date(row.updated_at),
      row.last_login_at ? new Date(row.last_login_at) : null,
      row.is_active
    );
  }
}
