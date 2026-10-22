import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { createHash, randomUUID } from 'crypto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateDemoOrderInput } from '../../libs/dto/order/order.input';
import { ShopOrder } from '../../libs/dto/order/order';
import { Product } from '../../libs/dto/product/product';
import { MemberStatus } from '../../libs/enums/member.enum';
import { ProductStatus } from '../../libs/enums/product.enum';
import { parseMemberPhone } from '../../libs/member-phone';

export const DEMO_SHIPPING_MINOR = 1500;

@Injectable()
export class OrderService {
	constructor(
		@InjectModel('ShopOrder')
		private readonly orders: Model<ShopOrder & { memberId: Types.ObjectId; requestId: string; requestHash: string }>,
		@InjectModel('Product') private readonly products: Model<Product>,
		@InjectModel('Member') private readonly members: Model<any>,
	) {}

	private async activeMember(memberId: string) {
		if (
			!/^[a-f\d]{24}$/i.test(String(memberId)) ||
			!(await this.members.exists({ _id: memberId, memberStatus: MemberStatus.ACTIVE }))
		) {
			throw new UnauthorizedException('Please sign in with an active account');
		}
	}

	async createDemoOrder(memberId: string, input: CreateDemoOrderInput): Promise<ShopOrder> {
		await this.activeMember(memberId);
		const dto = plainToInstance(CreateDemoOrderInput, input);
		if (!dto || (await validate(dto, { whitelist: true, forbidNonWhitelisted: true })).length || !dto.shipping) {
			throw new BadRequestException('Check your shopping bag and delivery details');
		}
		const items = dto.items
			.map((item) => ({ productId: item.productId.toLowerCase(), quantity: item.quantity }))
			.sort((a, b) => a.productId.localeCompare(b.productId));
		const shipping = {
			recipient: dto.shipping.recipient.trim(),
			phone: parseMemberPhone(dto.shipping.phone)!.number,
			country: dto.shipping.country.trim(),
			city: dto.shipping.city.trim(),
			address: dto.shipping.address.trim(),
			postalCode: dto.shipping.postalCode.trim(),
		};
		if (Object.values(shipping).some((value) => value.length < 2))
			throw new BadRequestException('Complete your delivery details');
		const requestHash = createHash('sha256')
			.update(JSON.stringify({ items, shipping, expectedSubtotalMinor: dto.expectedSubtotalMinor }))
			.digest('hex');
		const filter = { memberId, requestId: dto.requestId };
		const existing = await this.orders.findOne(filter).lean().exec();
		if (existing) return this.sameRequest(existing, requestHash);

		const catalog = await this.products
			.find({
				_id: { $in: items.map((item) => new Types.ObjectId(item.productId)) },
				productStatus: ProductStatus.ACTIVE,
			})
			.lean()
			.exec();
		if (catalog.length !== items.length)
			throw new BadRequestException('Some products are no longer available. Refresh your bag.');
		const snapshots = items.map((item) => {
			const product = catalog.find((entry) => String(entry._id) === item.productId)!;
			const unitPriceMinor = Math.round(product.productPrice * 100);
			if (!Number.isSafeInteger(unitPriceMinor) || unitPriceMinor < 1)
				throw new BadRequestException('A product price is invalid');
			return { ...item, title: product.productTitle, image: product.productImages[0] ?? '', unitPriceMinor };
		});
		const subtotalMinor = snapshots.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);
		if (!Number.isSafeInteger(subtotalMinor + DEMO_SHIPPING_MINOR))
			throw new BadRequestException('Order amount is too large');
		if (subtotalMinor !== dto.expectedSubtotalMinor)
			throw new ConflictException('Prices changed. Refresh your bag before confirming.');
		// Demo only: never mark an order PAID, charge a card, reserve stock, or change product status.
		await this.orders.init(); // Ensure the retry protection's unique index exists before accepting orders.
		try {
			return await this.orders.create({
				...filter,
				requestHash,
				orderNumber: `OLM-${randomUUID()}`,
				status: 'DEMO_CONFIRMED',
				paymentMethod: 'DEMO_VISA',
				isDemo: true,
				currency: 'USD',
				items: snapshots,
				shipping,
				subtotalMinor,
				shippingMinor: DEMO_SHIPPING_MINOR,
				totalMinor: subtotalMinor + DEMO_SHIPPING_MINOR,
			});
		} catch (error) {
			if (error?.code === 11000) {
				const retried = await this.orders.findOne(filter).lean().exec();
				if (retried) return this.sameRequest(retried, requestHash);
			}
			throw error;
		}
	}

	private sameRequest(order: any, hash: string): ShopOrder {
		if (order.requestHash !== hash)
			throw new ConflictException('This checkout was already used. Start a new checkout.');
		return order;
	}
	async getMyOrders(memberId: string): Promise<ShopOrder[]> {
		await this.activeMember(memberId);
		return this.orders.find({ memberId }).sort({ createdAt: -1, _id: -1 }).limit(50).lean().exec();
	}
	async getMyOrder(memberId: string, orderId: string): Promise<ShopOrder> {
		await this.activeMember(memberId);
		if (!/^[a-f\d]{24}$/i.test(orderId)) throw new BadRequestException('Invalid order');
		const order = await this.orders.findOne({ _id: orderId, memberId }).lean().exec();
		if (!order) throw new NotFoundException('Order not found');
		return order as any;
	}
}
