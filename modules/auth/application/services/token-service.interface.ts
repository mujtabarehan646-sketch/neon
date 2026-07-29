/**
 * TokenService Interface
 * 
 * Abstraction for JWT token generation and validation.
 */

export interface TokenPayload {
  userId: string;
  email: string;
  organizationId: string;
  role: string;
}

export interface TokenService {
  generateAccessToken(payload: TokenPayload): Promise<string>;
  generateRefreshToken(userId: string): Promise<string>;
  verifyAccessToken(token: string): Promise<TokenPayload>;
  verifyRefreshToken(token: string): Promise<{ userId: string }>;
  revokeRefreshToken(token: string): Promise<void>;
}
