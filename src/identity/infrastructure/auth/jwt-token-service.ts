import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TokenService, TokenPayload } from '../ports/token-service';

@Injectable()
export class JwtTokenService implements TokenService {
  constructor(private readonly jwtService: JwtService) {}

  async generateAccessToken(payload: TokenPayload): Promise<string> {
    return this.jwtService.sign(payload, {
      expiresIn: '15m',
      audience: 'hermes-identity',
      issuer: 'hermes-ai-os',
    });
  }

  async generateRefreshToken(payload: TokenPayload): Promise<string> {
    return this.jwtService.sign(payload, {
      expiresIn: '7d',
      audience: 'hermes-identity-refresh',
      issuer: 'hermes-ai-os',
    });
  }

  async verifyToken(token: string): Promise<TokenPayload> {
    try {
      return await this.jwtService.verifyAsync<TokenPayload>(token, {
        audience: ['hermes-identity', 'hermes-identity-refresh'],
        issuer: 'hermes-ai-os',
      });
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  async decodeToken(token: string): Promise<TokenPayload | null> {
    try {
      return this.jwtService.decode(token) as TokenPayload;
    } catch (error) {
      return null;
    }
  }
}
