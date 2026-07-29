import { FastifyRequest, FastifyReply } from 'fastify';

export interface AuthenticatedRequest extends FastifyRequest {
  user: {
    id: string;
    email: string;
    role: 'super_admin' | 'admin' | 'member' | 'viewer';
    tenantId: string;
  };
}

export class AuthenticationMiddleware {
  constructor(private readonly tokenService: any) {}

  async handle(request: AuthenticatedRequest, reply: FastifyReply) {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Missing or invalid authorization header',
      });
    }

    const token = authHeader.substring(7);

    try {
      const payload = await this.tokenService.verifyToken(token);
      
      request.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        tenantId: payload.tenantId,
      };

      // Set PostgreSQL session variables for RLS
      request.headers['x-tenant-id'] = payload.tenantId;
      request.headers['x-user-role'] = payload.role;
    } catch (error) {
      return reply.status(401).send({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Invalid or expired token',
      });
    }
  }
}

export class AuthorizationMiddleware {
  private readonly roleHierarchy = {
    super_admin: 4,
    admin: 3,
    member: 2,
    viewer: 1,
  };

  constructor(private readonly requiredRole: string) {}

  handle(request: AuthenticatedRequest, reply: FastifyReply) {
    const userRole = request.user.role;
    const requiredLevel = this.roleHierarchy[this.requiredRole];
    const userLevel = this.roleHierarchy[userRole];

    if (!userLevel || userLevel < requiredLevel) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'Forbidden',
        message: `Insufficient permissions. Required: ${this.requiredRole}`,
      });
    }
  }
}
