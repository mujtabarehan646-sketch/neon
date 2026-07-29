/**
 * Common type definitions used throughout the application
 */

/**
 * UUID string format
 */
export type UUID = string;

/**
 * ISO 8601 timestamp string
 */
export type Timestamp = string;

/**
 * Generic entity identifier
 */
export type EntityId<T = unknown> = UUID & { __entity: T };

/**
 * Organization identifier
 */
export type OrganizationId = EntityId<'Organization'>;

/**
 * User identifier
 */
export type UserId = EntityId<'User'>;

/**
 * Agent identifier
 */
export type AgentId = EntityId<'Agent'>;

/**
 * Task identifier
 */
export type TaskId = EntityId<'Task'>;

/**
 * Workflow identifier
 */
export type WorkflowId = EntityId<'Workflow'>;

/**
 * Conversation identifier
 */
export type ConversationId = EntityId<'Conversation'>;

/**
 * Message identifier
 */
export type MessageId = EntityId<'Message'>;

/**
 * Role identifier
 */
export type RoleId = EntityId<'Role'>;

/**
 * Permission string format
 */
export type Permission = `${string}:${string}`;

/**
 * Email address with validation
 */
export type Email = string & { __email: true };

/**
 * URL string with validation
 */
export type Url = string & { __url: true };

/**
 * Nullable type helper
 */
export type Nullable<T> = T | null;

/**
 * Optional type helper
 */
export type Optional<T> = T | undefined;

/**
 * Deep partial type helper
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/**
 * Make specific properties required
 */
export type RequireAtLeastOne<T, Keys extends keyof T = keyof T> = Pick<
  T,
  Exclude<keyof T, Keys>
> &
  {
    [K in Keys]-?: Required<Pick<T, K>> & Partial<Pick<T, Exclude<Keys, K>>>;
  }[Keys];

/**
 * Make specific properties mutually exclusive
 */
export type AtMostOne<T, Keys extends keyof T = keyof T> = Pick<
  T,
  Exclude<keyof T, Keys>
> &
  {
    [K in Keys]-?: Required<Pick<T, K>> &
      Partial<Record<Exclude<Keys, K>, undefined>>;
  }[Keys];
