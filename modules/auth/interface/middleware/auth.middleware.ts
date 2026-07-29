/**
 * Authentication Middleware
 * 
 * Validates JWT access tokens and attaches user context to requests.
 * Implements bearer token authentication pattern.
 */

import { FastifyRequest, FastifyReply, onRequestHookHandler } from 'fastify';
import { TokenService } from '../../application/services/token-service.interface';

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      userId: string;
      email: string;
      organizationId: string;
      role: string;
    };
  }
}

export class AuthMiddleware {
  constructor(private readonly tokenService: TokenService) {}

  /**
   * Fastify onRequest hook for protecting routes
   */
  authenticate(): onRequestHookHandler {
    return async (request, reply) => {
      const authHeader = request.headers.authorization;

      if (!authHeader) {
        reply.status(401).send({
          success: false,
          error: 'UNAUTHORIZED',
          message: 'Missing authorization header',
        });
        return;
      }

      const parts = authHeader.split(' ');

      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        reply.status(401).send({
          success: false,
          error: 'UNAUTHORIZED',
          message: 'Invalid authorization format. Use: Bearer <token>',
        });
        return;
      }

      const token = parts[1];

      try {
        const payload = await this.tokenService.verifyAccessToken(token);

        request.user = {
          userId: payload.userId,
          email: payload.email,
          organizationId: payload.organizationId,
          role: payload.role,
        };
      } catch (error) {
        reply.status(401).send({
          success: false,
          error: 'UNAUTHORIZED',
          message: error instanceof Error ? error.message : 'Invalid token',
        });
        return;
      }
    };
  }

  /**
   * Optional authentication - doesn't fail if token is missing/invalid
   * Useful for routes that behave differently for authenticated users
   */
  optionalAuthenticate(): onRequestHookHandler {
    return async (request, _reply) => {
      const authHeader = request.headers.authorization;

      if (!authHeader) {
        return;
      }

      const parts = authHeader.split(' ');

      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return;
      }

      const token = parts[1];

      try {
        const payload = await this.tokenService.verifyAccessToken(token);

        request.user = {
          userId: payload.userId,
          email: payload.email,
          organizationId: payload.organizationId,
          role: payload.role,
        };
      } catch (error) {
        // Silently ignore - authentication is optional
      }
    };
  }
}
