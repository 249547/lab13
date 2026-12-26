import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { ProductsModule } from '../products/products.module.js';
import { ReviewsModule } from '../reviews/reviews.module.js';
import { UsersModule } from '../users/users.module.js';
import { ApiAuthGuard } from '../common/api-auth.guard.js';
import { ApiController } from './api.controller.js';

@Module({
  imports: [ProductsModule, CartModule, OrdersModule, ReviewsModule, UsersModule],
  controllers: [ApiController],
  providers: [ApiAuthGuard],
})
export class ApiModule {}
