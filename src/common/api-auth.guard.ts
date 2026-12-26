import { timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UsersService } from '../users/users.service.js';
import { trace } from './flow-trace.js';

export type ApiRole = 'customer' | 'admin';
export const API_ROLES_KEY = 'api-roles';
export const ApiRoles = (...roles: ApiRole[]) => SetMetadata(API_ROLES_KEY, roles);

export interface ApiRequest extends Request {
  apiUserId?: number;
}

@Injectable()
export class ApiAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ApiRequest>();
    const authorization = request.get('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(authorization);
    const expectedToken = process.env.API_DEMO_TOKEN ?? 'demo-token';
    const sentToken = Buffer.from(match?.[1] ?? '');
    const expected = Buffer.from(expectedToken);

    if (
      sentToken.length !== expected.length ||
      !timingSafeEqual(sentToken, expected)
    ) {
      trace('GUARD', 'ApiAuthGuard: invalid or missing bearer token, denied');
      throw new UnauthorizedException('A valid Bearer token is required.');
    }

    const role = request.get('x-user-role');
    if (role !== 'customer' && role !== 'admin') {
      throw new ForbiddenException('x-user-role must be customer or admin.');
    }

    const required = this.reflector.getAllAndOverride<ApiRole[]>(API_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required?.length && !required.includes(role)) {
      trace('GUARD', `ApiAuthGuard: needs [${required}], request role is "${role}", denied`);
      throw new ForbiddenException('You do not have access to this endpoint.');
    }

    request.apiUserId = await this.users.apiCustomerId();
    trace('GUARD', `ApiAuthGuard: valid bearer token, role "${role}" allowed`);
    return true;
  }
}
