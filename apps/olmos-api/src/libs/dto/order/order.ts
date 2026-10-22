import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class OrderItem {
	@Field() productId: string;
	@Field() title: string;
	@Field() image: string;
	@Field(() => Int) quantity: number;
	@Field(() => Float) unitPriceMinor: number;
}
@ObjectType()
export class ShippingAddress {
	@Field() recipient: string;
	@Field() phone: string;
	@Field() country: string;
	@Field() city: string;
	@Field() address: string;
	@Field() postalCode: string;
}
@ObjectType()
export class ShopOrder {
	@Field(() => String) _id: any;
	@Field() orderNumber: string;
	@Field() status: string;
	@Field() paymentMethod: string;
	@Field() isDemo: boolean;
	@Field() currency: string;
	@Field(() => [OrderItem]) items: OrderItem[];
	@Field(() => ShippingAddress) shipping: ShippingAddress;
	@Field(() => Float) subtotalMinor: number;
	@Field(() => Float) shippingMinor: number;
	@Field(() => Float) totalMinor: number;
	@Field(() => Date) createdAt: Date;
}
