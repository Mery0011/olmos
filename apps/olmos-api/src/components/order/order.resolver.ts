import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { AuthMember } from '../auth/decorators/authMember.decorator';
import { CreateDemoOrderInput } from '../../libs/dto/order/order.input';
import { ShopOrder } from '../../libs/dto/order/order';
import { OrderService } from './order.service';

@Resolver()
@UseGuards(AuthGuard)
export class OrderResolver {
	constructor(private readonly service: OrderService) {}
	@Mutation(() => ShopOrder)
	createDemoOrder(@AuthMember('_id') memberId: string, @Args('input') input: CreateDemoOrderInput) {
		return this.service.createDemoOrder(memberId, input);
	}
	@Query(() => [ShopOrder])
	getMyOrders(@AuthMember('_id') memberId: string) {
		return this.service.getMyOrders(memberId);
	}
	@Query(() => ShopOrder)
	getMyOrder(@AuthMember('_id') memberId: string, @Args('orderId') orderId: string) {
		return this.service.getMyOrder(memberId, orderId);
	}
}
