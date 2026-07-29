/**
 * UserRegistered Domain Event
 * 
 * Emitted when a new user registers in the system.
 */

import { DomainEvent } from '../../../../shared/kernel/domain-event';

export interface UserRegisteredPayload {
  userId: string;
  email: string;
  organizationId: string;
  timestamp: Date;
}

export class UserRegistered extends DomainEvent<UserRegisteredPayload> {
  constructor(payload: UserRegisteredPayload) {
    super('user.registered', payload);
  }
}
