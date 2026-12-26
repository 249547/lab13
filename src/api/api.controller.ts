import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CartService } from '../cart/cart.service.js';
import { ApiAuthGuard, ApiRoles } from '../common/api-auth.guard.js';
import type { ApiRequest } from '../common/api-auth.guard.js';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { ParsePositiveIntPipe } from '../common/parse-positive-int.pipe.js';
import { RequestTimingInterceptor } from '../common/request-timing.interceptor.js';
import { trace } from '../common/flow-trace.js';
import { TransformInterceptor } from '../common/transform.interceptor.js';
import { CheckoutError, OrdersService } from '../orders/orders.service.js';
import { ProductsService } from '../products/products.service.js';
import { ReviewsService } from '../reviews/reviews.service.js';
import { AddApiCartItemDto } from './dto/api-cart.dto.js';
import { CreateApiOrderDto } from './dto/api-order.dto.js';
import { CreateApiProductDto, UpdateApiProductDto } from './dto/api-product.dto.js';
import { CreateApiReviewDto } from './dto/api-review.dto.js';

@Controller('api')
@UseGuards(ApiAuthGuard)
@UseInterceptors(TransformInterceptor, RequestTimingInterceptor)
@UseFilters(ApiExceptionFilter)
export class ApiController {
  constructor(
    private readonly products: ProductsService,
    private readonly cart: CartService,
    private readonly orders: OrdersService,
    private readonly reviews: ReviewsService,
  ) {}

  @Get('products')
  @ApiRoles('customer')
  listProducts() {
    trace('CONTROLLER', 'ApiController.listProducts()');
    return this.products.findAll({});
  }

  @Get('products/:id')
  @ApiRoles('customer')
  async getProduct(@Param('id', ParsePositiveIntPipe) id: number) {
    trace('CONTROLLER', `ApiController.getProduct(): product ${id}`);
    const product = await this.products.findOne(id);
    if (!product) throw new NotFoundException('Product not found.');
    return product;
  }

  @Post('products')
  @ApiRoles('admin')
  createProduct(@Body() dto: CreateApiProductDto) {
    trace('CONTROLLER', `ApiController.createProduct(): "${dto.name}"`);
    return this.products.create({
      name: dto.name,
      price: dto.price,
      description: dto.description ?? 'Product added through the API.',
      category: dto.category ?? 'General',
      stock: dto.stock ?? 0,
      emoji: dto.emoji ?? '📦',
      color: dto.color ?? '#D9E2F2',
    });
  }

  @Put('products/:id')
  @ApiRoles('admin')
  updateProduct(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Body() dto: UpdateApiProductDto,
  ) {
    trace('CONTROLLER', `ApiController.updateProduct(): product ${id}`);
    return this.products.update(id, dto);
  }

  @Delete('products/:id')
  @ApiRoles('admin')
  async deleteProduct(@Param('id', ParsePositiveIntPipe) id: number) {
    trace('CONTROLLER', `ApiController.deleteProduct(): product ${id}`);
    await this.products.delete(id);
    return { deleted: true };
  }

  @Get('cart')
  @ApiRoles('customer')
  getCart(@Req() req: ApiRequest) {
    trace('CONTROLLER', 'ApiController.getCart()');
    return this.cart.getCart(this.customerId(req));
  }

  @Post('cart')
  @ApiRoles('customer')
  async addToCart(@Body() dto: AddApiCartItemDto, @Req() req: ApiRequest) {
    trace('CONTROLLER', `ApiController.addToCart(): product ${dto.productId}`);
    if (!(await this.products.findOne(dto.productId))) {
      throw new NotFoundException('Product not found.');
    }
    const result = await this.cart.add(this.customerId(req), dto.productId, dto.quantity ?? 1);
    if (!result.ok) throw new ConflictException(result.message);
    return result;
  }

  @Delete('cart/:id')
  @ApiRoles('customer')
  async removeFromCart(@Param('id', ParsePositiveIntPipe) id: number, @Req() req: ApiRequest) {
    trace('CONTROLLER', `ApiController.removeFromCart(): item ${id}`);
    const result = await this.cart.remove(this.customerId(req), id);
    if (!result.ok) throw new NotFoundException(result.message);
    return result;
  }

  @Get('orders')
  @ApiRoles('customer')
  getOrders(@Req() req: ApiRequest) {
    trace('CONTROLLER', 'ApiController.getOrders()');
    return this.orders.findAllForUser(this.customerId(req));
  }

  @Post('orders')
  @ApiRoles('customer')
  async createOrder(@Body() dto: CreateApiOrderDto, @Req() req: ApiRequest) {
    trace('CONTROLLER', 'ApiController.createOrder()');
    try {
      return await this.orders.placeOrder(this.customerId(req), {
        fullName: dto.customer,
        paymentMethod: 'cod',
      });
    } catch (error) {
      if (error instanceof CheckoutError) throw new ConflictException(error.message);
      throw error;
    }
  }

  @Get('reviews')
  @ApiRoles('customer')
  getReviews() {
    trace('CONTROLLER', 'ApiController.getReviews()');
    return this.reviews.all();
  }

  @Post('reviews')
  @ApiRoles('customer')
  async createReview(@Body() dto: CreateApiReviewDto, @Req() req: ApiRequest) {
    trace('CONTROLLER', `ApiController.createReview(): product ${dto.productId}`);
    if (!(await this.products.findOne(dto.productId))) {
      throw new NotFoundException('Product not found.');
    }
    const result = await this.reviews.save(this.customerId(req), dto.productId, dto);
    if (!result.ok) throw new BadRequestException(result.message);
    return result;
  }

  private customerId(req: ApiRequest): number {
    if (!req.apiUserId) throw new BadRequestException('The API customer identity was not initialized.');
    return req.apiUserId;
  }
}
