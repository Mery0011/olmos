import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import ProductSchema from '../../schemas/Product.model';
import MemberSchema from '../../schemas/Member.model';
import OrderSchema from '../../schemas/Order.model';
import { OrderService } from './order.service';
import { OrderResolver } from './order.resolver';

@Module({
	imports: [
		AuthModule,
		MongooseModule.forFeature([
			{ name: 'ShopOrder', schema: OrderSchema },
			{ name: 'Product', schema: ProductSchema },
			{ name: 'Member', schema: MemberSchema },
		]),
	],
	providers: [OrderService, OrderResolver],
})
export class OrderModule {}
