jest.mock('uuid', () => ({ v4: jest.fn() }));
import { Types, model } from 'mongoose';
import { OrderService } from './order.service';
import { ProductService } from '../product/product.service';
import { CreateDemoOrderInput } from '../../libs/dto/order/order.input';
import OrderSchema from '../../schemas/Order.model';
import { OrderResolver } from './order.resolver';
import { AuthGuard } from '../auth/guards/auth.guard';
import { GUARDS_METADATA } from '@nestjs/common/constants';

const member = '507f1f77bcf86cd799439011';
const productId = '507f1f77bcf86cd799439012';
const orderId = '507f1f77bcf86cd799439013';
const requestId = 'd9428888-122b-4ca5-b871-34b9ff146daa';
const input = (): CreateDemoOrderInput => ({
	items: [{ productId, quantity: 2 }],
	requestId,
	expectedSubtotalMinor: 25800,
	shipping: {
		recipient: 'Demo Customer',
		phone: '+821012345678',
		country: 'South Korea',
		city: 'Seoul',
		address: '123 Demo Street',
		postalCode: '04524',
	},
});
function fixture() {
	let record: any = null;
	const products: any = {
		find: jest
			.fn()
			.mockReturnValue({
				lean: () => ({
					exec: async () => [
						{
							_id: new Types.ObjectId(productId),
							productTitle: 'Ring',
							productPrice: 129,
							productImages: ['uploads/product/ring.png'],
						},
					],
				}),
			}),
	};
	const orders: any = {
		init: jest.fn().mockResolvedValue(null),
		findOne: jest.fn().mockImplementation(() => ({ lean: () => ({ exec: async () => record }) })),
		create: jest.fn().mockImplementation(async (value) => (record = { _id: orderId, ...value, createdAt: new Date() })),
	};
	const members: any = { exists: jest.fn().mockResolvedValue({ _id: member }) };
	const service = new OrderService(orders, products, members);
	return {
		service,
		orders,
		products,
		members,
		setRecord: (value: any) => {
			record = value;
		},
	};
}
describe('Demo checkout', () => {
	it('prices in integer cents on the server, snapshots catalog and adds exactly $15; never charges or changes stock', async () => {
		const { service, orders, products } = fixture();
		const order = await service.createDemoOrder(member, input());
		expect(order).toMatchObject({
			status: 'DEMO_CONFIRMED',
			paymentMethod: 'DEMO_VISA',
			isDemo: true,
			currency: 'USD',
			subtotalMinor: 25800,
			shippingMinor: 1500,
			totalMinor: 27300,
		});
		expect(order.items[0]).toMatchObject({ title: 'Ring', unitPriceMinor: 12900, quantity: 2 });
		expect(orders.init).toHaveBeenCalled();
		expect(Object.keys(products)).toEqual(['find']);
		expect(orders.create.mock.calls[0][0]).not.toHaveProperty('cardNumber');
		expect(products.find.mock.calls[0][0].productStatus).toBe('ACTIVE');
	});
	it('returns the same order for retries even after the catalog changes', async () => {
		const { service, orders, products } = fixture();
		const first = await service.createDemoOrder(member, input());
		const second = await service.createDemoOrder(member, input());
		expect(second._id).toEqual(first._id);
		expect(orders.create).toHaveBeenCalledTimes(1);
		expect(products.find).toHaveBeenCalledTimes(1);
	});
	it('rejects reusing the same retry key for a different checkout', async () => {
		const { service, orders } = fixture();
		await service.createDemoOrder(member, input());
		await expect(service.createDemoOrder(member, { ...input(), items: [{ productId, quantity: 1 }] })).rejects.toThrow(
			'already used',
		);
		expect(orders.create).toHaveBeenCalledTimes(1);
	});
	it('recovers concurrent duplicate creates through the unique member/request index', async () => {
		const f = fixture();
		const first = await f.service.createDemoOrder(member, input());
		f.orders.findOne.mockReturnValueOnce({ lean: () => ({ exec: async () => null }) });
		f.orders.create.mockRejectedValueOnce({ code: 11000 });
		const second = await f.service.createDemoOrder(member, input());
		expect(second._id).toBe(first._id);
		expect(OrderSchema.indexes()).toContainEqual([
			{ memberId: 1, requestId: 1 },
			expect.objectContaining({ unique: true }),
		]);
	});
	it('rejects forged totals, prices, roles, real-payment status and card fields before creating', async () => {
		for (const patch of [
			{ totalMinor: 1 },
			{ status: 'PAID' },
			{ isDemo: false },
			{ cardNumber: 'do-not-collect' },
			{ shippingMinor: 0 },
			{ memberId: productId },
		]) {
			const f = fixture();
			await expect(f.service.createDemoOrder(member, { ...input(), ...patch } as any)).rejects.toThrow();
			expect(f.orders.create).not.toHaveBeenCalled();
		}
		const f = fixture();
		await expect(f.service.createDemoOrder(member, { ...input(), expectedSubtotalMinor: 1 })).rejects.toThrow(
			'Prices changed',
		);
		expect(f.orders.create).not.toHaveBeenCalled();
	});
	it('rejects missing address, duplicate IDs, excessive quantities, invalid phones and empty carts', async () => {
		for (const patch of [
			{ shipping: undefined },
			{ shipping: { ...input().shipping, phone: 'abc' } },
			{ shipping: { ...input().shipping, recipient: '  ' } },
			{ items: [] },
			{ items: [{ productId, quantity: 0 }] },
			{ items: [{ productId, quantity: 11 }] },
			{ items: [input().items[0], input().items[0]] },
			{ items: [{ productId: 'bad-id', quantity: 1 }] },
		]) {
			const f = fixture();
			await expect(f.service.createDemoOrder(member, { ...input(), ...patch } as any)).rejects.toThrow();
			expect(f.orders.create).not.toHaveBeenCalled();
		}
	});
	it('rejects sold/missing products, invalid amounts and changed prices', async () => {
		for (const catalog of [
			[],
			[{ _id: new Types.ObjectId(productId), productPrice: NaN }],
			[{ _id: new Types.ObjectId(productId), productPrice: 130, productImages: [] }],
		]) {
			const f = fixture();
			f.products.find.mockReturnValue({ lean: () => ({ exec: async () => catalog }) });
			await expect(f.service.createDemoOrder(member, input())).rejects.toThrow();
			expect(f.orders.create).not.toHaveBeenCalled();
		}
	});
	it('requires an active persisted member for orders, including reads', async () => {
		const f = fixture();
		f.members.exists.mockResolvedValue(null);
		await expect(f.service.createDemoOrder(member, input())).rejects.toThrow('active account');
		await expect(f.service.getMyOrders(member)).rejects.toThrow('active account');
		expect(f.orders.create).not.toHaveBeenCalled();
		expect(Reflect.getMetadata(GUARDS_METADATA, OrderResolver)).toContain(AuthGuard);
	});
	it('scopes every detail read to the authenticated member and bounds history', async () => {
		const f = fixture();
		await expect(f.service.getMyOrder(member, orderId)).rejects.toThrow('not found');
		expect(f.orders.findOne).toHaveBeenCalledWith({ _id: orderId, memberId: member });
		await expect(f.service.getMyOrder(member, 'bad')).rejects.toThrow('Invalid order');
		const limit = jest.fn().mockReturnValue({ lean: () => ({ exec: async () => [] }) });
		f.orders.find = jest.fn().mockReturnValue({ sort: () => ({ limit }) });
		await f.service.getMyOrders(member);
		expect(f.orders.find).toHaveBeenCalledWith({ memberId: member });
		expect(limit).toHaveBeenCalledWith(50);
	});
	it('schema prohibits real-paid statuses and non-demo orders', () => {
		const Order = model('DemoOrderContractTest', OrderSchema);
		const invalid = new Order({ status: 'PAID', paymentMethod: 'VISA', isDemo: false });
		expect(invalid.validateSync()?.errors).toHaveProperty('status');
		expect(invalid.validateSync()?.errors).toHaveProperty('paymentMethod');
		expect(invalid.validateSync()?.errors).toHaveProperty('isDemo');
	});
});

describe('Cart catalog reads', () => {
	it('uses a bounded ID query, hides deleted products and never records views', async () => {
		const find = jest.fn().mockReturnValue({ lean: () => ({ exec: async () => [] }) });
		const service = new ProductService({ find } as any, {} as any, {} as any, {} as any);
		await service.getCartProducts([productId]);
		expect(find.mock.calls[0][0].productStatus).toEqual({ $in: ['ACTIVE', 'SOLD'] });
		for (const ids of [[], ['bad'], Array(51).fill(productId)])
			await expect(service.getCartProducts(ids)).rejects.toThrow();
		expect(find).toHaveBeenCalledTimes(1);
	});
});
