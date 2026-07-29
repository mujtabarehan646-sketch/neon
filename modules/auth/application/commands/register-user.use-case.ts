/**
 * RegisterUser Use Case
 * 
 * Handles user registration with validation and domain event emission.
 */

import { User } from '../../domain/entities/user';
import { UserRegistered } from '../../domain/events/user-registered';
import { UserRepository } from '../../domain/repositories/user-repository';
import { Email } from '../../domain/value-objects/email';
import { PasswordHash } from '../../domain/value-objects/password-hash';
import { UserId } from '../../domain/value-objects/user-id';
import { UserRole } from '../../domain/value-objects/user-role';
import { UserStatus } from '../../domain/value-objects/user-status';
import { RegisterUserCommand } from '../commands/register-user.command';
import { PasswordHasher } from '../services/password-hasher.interface';
import { EventBus } from '../../../../shared/kernel/event-bus';

interface RegisterUserResult {
  success: true;
  userId: string;
}

interface RegisterUserError {
  success: false;
  error: 'EMAIL_EXISTS' | 'INVALID_INPUT' | 'ORGANIZATION_NOT_FOUND';
  message: string;
}

export type RegisterUserResponse = RegisterUserResult | RegisterUserError;

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: RegisterUserCommand): Promise<RegisterUserResponse> {
    try {
      // Validate email uniqueness
      const email = Email.create(command.email);
      const exists = await this.userRepository.existsByEmail(email);
      
      if (exists) {
        return {
          success: false,
          error: 'EMAIL_EXISTS',
          message: 'Email is already registered',
        };
      }

      // Hash password
      const passwordHash = PasswordHash.create(
        await this.passwordHasher.hash(command.password),
      );

      // Determine role based on organization membership count
      const memberCount = await this.userRepository.countByOrganizationId(
        command.organizationId,
      );
      const role = memberCount === 0 ? UserRole.owner() : UserRole.member();

      // Create user entity
      const user = User.create({
        id: UserId.generate(),
        email,
        passwordHash,
        firstName: command.firstName,
        lastName: command.lastName,
        status: UserStatus.pending(),
        role,
        organizationId: command.organizationId,
        emailVerified: false,
      });

      // Persist user
      await this.userRepository.save(user);

      // Emit domain event
      this.eventBus.publish(
        new UserRegistered({
          userId: user.getId(),
          email: user.getEmail(),
          organizationId: user.getOrganizationId(),
          timestamp: new Date(),
        }),
      );

      return {
        success: true,
        userId: user.getId(),
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('Invalid email')) {
        return {
          success: false,
          error: 'INVALID_INPUT',
          message: error.message,
        };
      }

      throw error;
    }
  }
}
