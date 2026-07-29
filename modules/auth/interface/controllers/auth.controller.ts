/**
 * Authentication Controller
 * 
 * Handles HTTP requests for authentication operations.
 * Follows REST conventions and returns consistent response formats.
 */

import { FastifyRequest, FastifyReply } from 'fastify';
import { RegisterUserUseCase } from '../../application/commands/register-user.use-case';
import { AuthenticateUserUseCase } from '../../application/commands/authenticate-user.use-case';
import { RegisterUserCommand } from '../../application/commands/register-user.command';
import { AuthenticateUserCommand } from '../../application/commands/authenticate-user.command';

interface RegisterUserBody {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationId: string;
}

interface AuthenticateUserBody {
  email: string;
  password: string;
}

export class AuthController {
  constructor(
    private readonly registerUseCase: RegisterUserUseCase,
    private readonly authenticateUseCase: AuthenticateUserUseCase,
  ) {}

  async register(
    request: FastifyRequest<{ Body: RegisterUserBody }>,
    reply: FastifyReply,
  ): Promise<void> {
    const { email, password, firstName, lastName, organizationId } = request.body;

    const command = new RegisterUserCommand(
      email,
      password,
      firstName,
      lastName,
      organizationId,
    );

    const result = await this.registerUseCase.execute(command);

    if (!result.success) {
      switch (result.error) {
        case 'EMAIL_EXISTS':
          reply.status(409).send({
            success: false,
            error: 'EMAIL_EXISTS',
            message: result.message,
          });
          return;
        case 'INVALID_INPUT':
          reply.status(400).send({
            success: false,
            error: 'INVALID_INPUT',
            message: result.message,
          });
          return;
        default:
          reply.status(500).send({
            success: false,
            error: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
          });
          return;
      }
    }

    reply.status(201).send({
      success: true,
      data: {
        userId: result.userId,
      },
    });
  }

  async login(
    request: FastifyRequest<{ Body: AuthenticateUserBody }>,
    reply: FastifyReply,
  ): Promise<void> {
    const { email, password } = request.body;

    const command = new AuthenticateUserCommand(email, password);

    const result = await this.authenticateUseCase.execute(command);

    if (!result.success) {
      switch (result.error) {
        case 'INVALID_CREDENTIALS':
          reply.status(401).send({
            success: false,
            error: 'INVALID_CREDENTIALS',
            message: result.message,
          });
          return;
        case 'USER_NOT_FOUND':
          reply.status(404).send({
            success: false,
            error: 'USER_NOT_FOUND',
            message: result.message,
          });
          return;
        case 'ACCOUNT_SUSPENDED':
          reply.status(403).send({
            success: false,
            error: 'ACCOUNT_SUSPENDED',
            message: result.message,
          });
          return;
        case 'EMAIL_NOT_VERIFIED':
          reply.status(403).send({
            success: false,
            error: 'EMAIL_NOT_VERIFIED',
            message: result.message,
          });
          return;
        default:
          reply.status(500).send({
            success: false,
            error: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
          });
          return;
      }
    }

    reply.status(200).send({
      success: true,
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        tokenType: 'Bearer' as const,
        user: {
          id: result.user.id,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          role: result.user.role,
          organizationId: result.user.organizationId,
        },
      },
    });
  }

  async logout(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    // Refresh token revocation handled by middleware
    reply.status(200).send({
      success: true,
      message: 'Successfully logged out',
    });
  }
}
