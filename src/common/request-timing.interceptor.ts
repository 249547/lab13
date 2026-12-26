import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Response } from 'express';
import { Observable, tap } from 'rxjs';
import { trace } from './flow-trace.js';

@Injectable()
export class RequestTimingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = Date.now();
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      tap({
        next: () => {
          response.setHeader('X-Response-Time', `${Date.now() - started}ms`);
          trace('INTERCEPTOR (after)', 'RequestTimingInterceptor: added X-Response-Time');
        },
        error: () => response.setHeader('X-Response-Time', `${Date.now() - started}ms`),
      }),
    );
  }
}
