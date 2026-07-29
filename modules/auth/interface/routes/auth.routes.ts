/**
 * Authentication Routes Configuration
 * 
 * Defines all authentication-related HTTP endpoints.
 * Follows REST conventions and API versioning.
 */

import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { AuthController } from '../controllers/auth.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { RBACMiddleware } from '../middleware/rbac.middleware';

interface AuthRoutesOptions {
  authController: AuthController;
  authMiddleware: AuthMiddleware;
}

export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (fastify, options) => {
  const { authController, authMiddleware } = options;

  // Public routes (no authentication required)
  
  /**
   * POST /api/v1/auth/register
   * Register a new user account
   */
  fastify.post(
    '/register',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Register a new user',
        body: {
          type: 'object',
          required: ['email', 'password', 'firstName', 'lastName', 'organizationId'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            firstName: { type: 'string', minLength: 1, maxLength: 50 },
            lastName: { type: 'string', minLength: 1, maxLength: 50 },
            organizationId: { type: 'string', format: 'uuid' },
          },
        },
        response: {
          201: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  userId: { type: 'string', format: 'uuid' },
                },
              },
            },
          },
        },
      },
    },
    authController.register.bind(authController),
  );

  /**
   * POST /api/v1/auth/login
   * Authenticate user and receive tokens
   */
  fastify.post(
    '/login',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Login user',
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  accessToken: { type: 'string' },
                  refreshToken: { type: 'string' },
                  expiresIn: { type: 'number' },
                  tokenType: { type: 'string' },
                  user: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      email: { type: 'string' },
                      firstName: { type: 'string' },
                      lastName: { type: 'string' },
                      role: { type: 'string' },
                      organizationId: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    authController.login.bind(authController),
  );

  // Protected routes (authentication required)

  /**
   * POST /api/v1/auth/logout
   * Logout user and revoke refresh token
   */
  fastify.post(
    '/logout',
    {
      preHandler: [authMiddleware.authenticate()],
      schema: {
        tags: ['Authentication'],
        summary: 'Logout user',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    authController.logout.bind(authController),
  );

  /**
   * GET /api/v1/auth/me
   * Get current authenticated user profile
   */
  fastify.get(
    '/me',
    {
      preHandler: [authMiddleware.authenticate()],
      schema: {
        tags: ['Authentication'],
        summary: 'Get current user profile',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  email: { type: 'string' },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                  role: { type: 'string' },
                  organizationId: { type: 'string' },
                  emailVerified: { type: 'boolean' },
                  lastLoginAt: { type: 'string', format: 'date-time' },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      if (!request.user) {
        reply.status(401).send({ success: false, error: 'UNAUTHORIZED' });
        return;
      }

      reply.send({
        success: true,
        data: {
          id: request.user.userId,
          email: request.user.email,
          firstName: '', // Would fetch from user repository
          lastName: '',
          role: request.user.role,
          organizationId: request.user.organizationId,
          emailVerified: false,
          lastLoginAt: undefined,
        },
      });
    },
  );
};
