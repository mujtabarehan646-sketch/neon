import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { RegisterUserCommand } from '../../application/commands/register-user-command';
import { AuthenticateUserCommand } from '../../application/commands/authenticate-user-command';
import { IdentityService } from '../../application/services/identity-service';

export class AuthController {
  constructor(private readonly identityService: IdentityService) {}

  async register(
    request: FastifyRequest<{
      Body: {
        email: string;
        password: string;
        tenantId: string;
        role?: 'member' | 'viewer';
      };
    }>,
    reply: FastifyReply
  ) {
    try {
      const { email, password, tenantId, role = 'member' } = request.body;

      const command = new RegisterUserCommand(email, password, tenantId, role);
      const result = await this.identityService.register(command);

      return reply.status(201).send({
        success: true,
        data: {
          user: {
            id: result.user.id.value,
            email: result.user.email.value,
            role: result.user.role,
            tenantId: result.user.tenantId,
          },
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        return reply.status(409).send({
          success: false,
          error: 'Conflict',
          message: error.message,
        });
      }

      return reply.status(500).send({
        success: false,
        error: 'Internal Server Error',
        message: 'Failed to register user',
      });
    }
  }

  async login(
    request: FastifyRequest<{
      Body: {
        email: string;
        password: string;
      };
    }>,
    reply: FastifyReply
  ) {
    try {
      const { email, password } = request.body;

      const command = new AuthenticateUserCommand(email, password);
      const result = await this.identityService.authenticate(command);

      return reply.status(200).send({
        success: true,
        data: {
          user: {
            id: result.user.id.value,
            email: result.user.email.value,
            role: result.user.role,
            tenantId: result.user.tenantId,
          },
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (error: any) {
      if (error.message.includes('Invalid credentials')) {
        return reply.status(401).send({
          success: false,
          error: 'Unauthorized',
          message: 'Invalid email or password',
        });
      }

      return reply.status(500).send({
        success: false,
        error: 'Internal Server Error',
        message: 'Failed to authenticate',
      });
    }
  }

  async refreshToken(
    request: FastifyRequest<{
      Body: {
        refreshToken: string;
      };
    }>,
    reply: FastifyReply
  ) {
    try {
      const { refreshToken } = request.body;

      const result = await this.identityService.refreshAccessToken(refreshToken);

      return reply.status(200).send({
        success: true,
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (error: any) {
      return reply.status(401).send({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid refresh token',
      });
    }
  }

  async me(
    request: FastifyRequest<{
      user: {
        id: string;
        email: string;
        role: string;
        tenantId: string;
      };
    }>,
    reply: FastifyReply
  ) {
    const user = request.user;

    return reply.status(200).send({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      },
    });
  }
}
