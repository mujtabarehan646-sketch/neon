/**
 * JWT Token Service Implementation
 * 
 * Production-grade JWT token management using @fastify/jwt.
 * Implements access and refresh token pattern for enhanced security.
 */

import { Signer, Verifier, createSigner, createVerifier } from 'fast-jwt';
import { randomUUID } from 'crypto';
import { TokenService, TokenPayload } from '../services/token-service.interface';

interface RefreshTokenRecord {
  id: string;
  userId: string;
  expiresAt: Date;
  revoked: boolean;
}

export class JwtTokenService implements TokenService {
  private readonly accessSigner: Signer;
  private readonly accessVerifier: Verifier;
  private readonly refreshSigner: Signer;
  private readonly refreshVerifier: Verifier;
  
  // In-memory store for refresh tokens (should be Redis in production)
  private readonly refreshTokens: Map<string, RefreshTokenRecord> = new Map();

  constructor(
    accessSecret: string,
    refreshSecret: string,
    private readonly accessTokenTtlSeconds: number = 900,  // 15 minutes
    private readonly refreshTokenTtlDays: number = 7,      // 7 days
  ) {
    this.accessSigner = createSigner({
      key: accessSecret,
      algorithm: 'HS256',
      expiresIn: `${accessTokenTtlSeconds}s`,
    });

    this.accessVerifier = createVerifier({
      key: accessSecret,
      algorithms: ['HS256'],
    });

    this.refreshSigner = createSigner({
      key: refreshSecret,
      algorithm: 'HS256',
      expiresIn: `${refreshTokenTtlDays}d`,
    });

    this.refreshVerifier = createVerifier({
      key: refreshSecret,
      algorithms: ['HS256'],
    });
  }

  async generateAccessToken(payload: TokenPayload): Promise<string> {
    return this.accessSigner({
      sub: payload.userId,
      email: payload.email,
      organizationId: payload.organizationId,
      role: payload.role,
    });
  }

  async generateRefreshToken(userId: string): Promise<string> {
    const tokenId = randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + this.refreshTokenTtlDays);

    const record: RefreshTokenRecord = {
      id: tokenId,
      userId,
      expiresAt,
      revoked: false,
    };

    this.refreshTokens.set(tokenId, record);

    return this.refreshSigner({
      sub: userId,
      jti: tokenId,
    });
  }

  async verifyAccessToken(token: string): Promise<TokenPayload> {
    try {
      const payload = await this.accessVerifier(token);
      
      if (!payload.sub || typeof payload.sub !== 'string') {
        throw new Error('Invalid access token: missing subject');
      }

      return {
        userId: payload.sub,
        email: payload.email as string,
        organizationId: payload.organizationId as string,
        role: payload.role as string,
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('expired')) {
        throw new Error('Access token expired');
      }
      throw new Error('Invalid access token');
    }
  }

  async verifyRefreshToken(token: string): Promise<{ userId: string }> {
    try {
      const payload = await this.refreshVerifier(token);

      if (!payload.sub || typeof payload.sub !== 'string') {
        throw new Error('Invalid refresh token: missing subject');
      }

      if (!payload.jti || typeof payload.jti !== 'string') {
        throw new Error('Invalid refresh token: missing token ID');
      }

      const record = this.refreshTokens.get(payload.jti);

      if (!record) {
        throw new Error('Refresh token not found');
      }

      if (record.revoked) {
        throw new Error('Refresh token has been revoked');
      }

      if (new Date() > record.expiresAt) {
        throw new Error('Refresh token expired');
      }

      if (record.userId !== payload.sub) {
        throw new Error('Refresh token user mismatch');
      }

      return { userId: payload.sub };
    } catch (error) {
      if (error instanceof Error && error.message.includes('expired')) {
        throw new Error('Refresh token expired');
      }
      throw new Error('Invalid refresh token');
    }
  }

  async revokeRefreshToken(token: string): Promise<void> {
    try {
      const payload = await this.refreshVerifier(token);
      
      if (payload.jti && typeof payload.jti === 'string') {
        const record = this.refreshTokens.get(payload.jti);
        if (record) {
          record.revoked = true;
          this.refreshTokens.set(payload.jti, record);
        }
      }
    } catch (error) {
      // Token is already invalid, nothing to revoke
    }
  }

  /**
   * Clean up expired refresh tokens (should run periodically)
   */
  cleanupExpiredTokens(): void {
    const now = new Date();
    for (const [tokenId, record] of this.refreshTokens.entries()) {
      if (now > record.expiresAt) {
        this.refreshTokens.delete(tokenId);
      }
    }
  }
}
