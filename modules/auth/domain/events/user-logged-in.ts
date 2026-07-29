/**
 * UserLoggedIn Domain Event
 * 
 * Emitted when a user successfully logs in.
 */

import { DomainEvent } from '../../../../shared/kernel/domain-event';

export interface UserLoggedInPayload {
  userId: string;
  email: string;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}

export class UserLoggedIn extends DomainEvent<UserLoggedInPayload> {
  constructor(payload: UserLoggedInPayload) {
    super('user.logged_in', payload);
  }
}
