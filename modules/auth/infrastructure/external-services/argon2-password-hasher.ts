/**
 * Argon2 Password Hasher Implementation
 * 
 * Production-grade password hashing using Argon2id algorithm.
 * Argon2id is the recommended choice for password hashing as it
 * provides protection against both side-channel and GPU attacks.
 */

import argon2 from 'argon2';
import { PasswordHasher } from '../services/password-hasher.interface';

export class Argon2PasswordHasher implements PasswordHasher {
  private readonly options: argon2.Options;

  constructor() {
    // OWASP recommended settings for Argon2id
    this.options = {
      type: argon2.argon2id,
      memoryCost: 65536, // 64 MB
      timeCost: 3,       // 3 iterations
      parallelism: 4,    // 4 parallel threads
      hashLength: 32,    // 32 bytes output
    };
  }

  async hash(password: string): Promise<string> {
    return argon2.hash(password, this.options);
  }

  async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch (error) {
      // If verification fails due to invalid hash format, return false
      return false;
    }
  }

  /**
   * Check if a hash needs to be rehashed due to algorithm updates
   * This allows gradual migration to stronger parameters
   */
  needsRehash(hash: string): boolean {
    return argon2.verify(hash, 'dummy-password').then(() => false).catch(() => true);
  }
}
