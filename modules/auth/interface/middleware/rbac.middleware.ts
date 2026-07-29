/**
 * Authorization Middleware (RBAC)
 * 
 * Enforces role-based access control on protected routes.
 * Must be used after authentication middleware.
 */

import { FastifyReply, onRequestHookHandler } from 'fastify';

export type UserRole = 'owner' | 'admin' | 'member' | 'viewer';

export interface RBACConfig {
  allowedRoles: UserRole[];
  allowOrganizationMatch?: boolean; // Require user's org to match request org
}

export class RBACMiddleware {
  /**
   * Create RBAC middleware for protecting routes based on roles
   */
  static protect(config: RBACConfig): onRequestHookHandler {
    return async (request, reply) => {
      // Ensure authentication was performed first
      if (!request.user) {
        reply.status(500).send({
          success: false,
          error: 'INTERNAL_ERROR',
          message: 'Authentication middleware must run before RBAC',
        });
        return;
      }

      const userRole = request.user.role as UserRole;
      const userOrgId = request.user.organizationId;

      // Check if user's role is allowed
      if (!config.allowedRoles.includes(userRole)) {
        reply.status(403).send({
          success: false,
          error: 'FORBIDDEN',
          message: `Required role: ${config.allowedRoles.join(' or ')}. Your role: ${userRole}`,
        });
        return;
      }

      // Optionally check organization match
      if (config.allowOrganizationMatch) {
        const requestOrgId = request.params?.organizationId || request.body?.organizationId;
        
        if (requestOrgId && requestOrgId !== userOrgId) {
          reply.status(403).send({
            success: false,
            error: 'FORBIDDEN',
            message: 'Access denied: Organization mismatch',
          });
          return;
        }
      }
    };
  }

  /**
   * Role hierarchy for permission checks
   * Higher index = more permissions
   */
  private static readonly ROLE_HIERARCHY: UserRole[] = [
    'viewer',
    'member',
    'admin',
    'owner',
  ];

  /**
   * Check if a role has at least the required permission level
   */
  static hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
    const userIndex = this.ROLE_HIERARCHY.indexOf(userRole);
    const requiredIndex = this.ROLE_HIERARCHY.indexOf(requiredRole);
    
    if (userIndex === -1 || requiredIndex === -1) {
      return false;
    }
    
    return userIndex >= requiredIndex;
  }

  /**
   * Require owner role
   */
  static requireOwner(): onRequestHookHandler {
    return this.protect({ allowedRoles: ['owner'] });
  }

  /**
   * Require admin or owner role
   */
  static requireAdmin(): onRequestHookHandler {
    return this.protect({ allowedRoles: ['admin', 'owner'] });
  }

  /**
   * Require member, admin, or owner role
   */
  static requireMember(): onRequestHookHandler {
    return this.protect({ allowedRoles: ['member', 'admin', 'owner'] });
  }

  /**
   * Allow any authenticated user (all roles)
   */
  static requireAuthenticated(): onRequestHookHandler {
    return this.protect({ allowedRoles: ['viewer', 'member', 'admin', 'owner'] });
  }
}
