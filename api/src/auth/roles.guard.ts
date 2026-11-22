import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';

interface AuthenticatedUser {
  role?: string;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Read required roles from the route handler (or class if applied at controller level)
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // 2. If no @Roles() metadata is defined, allow access by default
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // 3. Get the authenticated user from the HTTP request
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    // 4. Safely deny if user or user.role is missing; otherwise check membership
    if (!user?.role) {
      return false;
    }

    return requiredRoles.includes(user.role);
  }
}