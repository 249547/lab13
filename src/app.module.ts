import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AdminModule } from './admin/admin.module.js';
import { ApiModule } from './api/api.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CartModule } from './cart/cart.module.js';
import { CsrfGuard } from './common/csrf.guard.js';
import { LocalsMiddleware } from './common/locals.middleware.js';
import { LoggingInterceptor } from './common/logging.interceptor.js';
import { RequestContextMiddleware } from './common/request-context.middleware.js';
import { RolesGuard } from './common/roles.guard.js';
import { TracedValidationPipe } from './common/traced-validation.pipe.js';
import { TrimStringsPipe } from './common/trim-strings.pipe.js';
import { ViewExceptionFilter } from './common/view-exception.filter.js';
import { OrdersModule } from './orders/orders.module.js';
import { ProductsModule } from './products/products.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        ...(process.env.DATABASE_URL
          ? { url: process.env.DATABASE_URL }
          : {
              host: process.env.DB_HOST ?? 'localhost',
              port: Number(process.env.DB_PORT ?? 5432),
              username: process.env.DB_USER ?? 'postgres',
              password: process.env.DB_PASSWORD ?? '',
              database: process.env.DB_NAME ?? 'ecommerce',
            }),
        autoLoadEntities: true,
        synchronize: false,
      }),
      dataSourceFactory: async (options) => {
        if (!options) throw new Error('PostgreSQL connection options were not provided.');
        const dataSource = new DataSource(options);
        await dataSource.initialize();
        const schema = await readFile(join(import.meta.dirname, 'database', 'schema.sql'), 'utf8');
        await dataSource.query(schema);
        return dataSource;
      },
    }),
    UsersModule,
    AuthModule,
    ProductsModule,
    ReviewsModule,
    CartModule,
    OrdersModule,
    AdminModule,
    ApiModule,
  ],
  providers: [
    // Global guards run in this order, before any controller-level guard.
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_GUARD, useClass: RolesGuard },

    // Global interceptors wrap every handler.
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },

    // Global pipes run in this order, before any controller-level or parameter-level pipe.
    { provide: APP_PIPE, useClass: TrimStringsPipe },
    {
      provide: APP_PIPE,
      useFactory: () =>
        new TracedValidationPipe({
          whitelist: true, // drop fields the DTO does not declare
          transform: true, // turn plain bodies into DTO instances and "5" into 5
        }),
    },

    // Global exception filter: the last stop for anything that throws.
    { provide: APP_FILTER, useClass: ViewExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  /** Middleware runs first, for every route, in this order. */
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestContextMiddleware, LocalsMiddleware).forRoutes('{*splat}');
  }
}
