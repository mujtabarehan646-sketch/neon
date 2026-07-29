/**
 * AuthenticateUser Command
 */

export interface AuthenticateUserCommand {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}
