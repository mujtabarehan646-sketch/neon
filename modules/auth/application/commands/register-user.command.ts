/**
 * RegisterUser Command
 */

export interface RegisterUserCommand {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationId: string;
  invitationCode?: string;
}
