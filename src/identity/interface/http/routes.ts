import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { AuthController } from './controllers/auth-controller';
import { AuthenticationMiddleware } from './middleware/auth-middleware';

export function registerAuthRoutes(
  fastify: FastifyInstance,
  authController: AuthController,
  authMiddleware: AuthenticationMiddleware
) {
  // Public routes
  fastify.post(
    '/auth/register',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password', 'tenantId'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            tenantId: { type: 'string', format: 'uuid' },
            role: { type: 'string', enum: ['member', 'viewer'] },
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
                  user: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      email: { type: 'string' },
                      role: { type: 'string' },
                      tenantId: { type: 'string' },
                    },
                  },
                  accessToken: { type: 'string' },
                  refreshToken: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => authController.register(request, reply)
  );

  fastify.post(
    '/auth/login',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) => authController.login(request, reply)
  );

  fastify.post(
    '/auth/refresh',
    {
      schema: {
        body: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) => authController.refreshToken(request, reply)
  );

  // Protected routes
  fastify.get(
    '/auth/me',
    {
      preHandler: [authMiddleware.handle.bind(authMiddleware)],
    },
    async (request, reply) => authController.me(request as any, reply)
  );
}
