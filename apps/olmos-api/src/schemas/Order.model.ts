import { Schema } from 'mongoose';

const item = new Schema(
	{
		productId: { type: Schema.Types.ObjectId, required: true },
		title: { type: String, required: true },
		image: { type: String, default: '' },
		quantity: { type: Number, required: true, min: 1, max: 10 },
		unitPriceMinor: { type: Number, required: true, min: 1 },
	},
	{ _id: false },
);
const shipping = new Schema(
	{
		recipient: { type: String, required: true },
		phone: { type: String, required: true },
		country: { type: String, required: true },
		city: { type: String, required: true },
		address: { type: String, required: true },
		postalCode: { type: String, required: true },
	},
	{ _id: false },
);
const OrderSchema = new Schema(
	{
		memberId: { type: Schema.Types.ObjectId, required: true, ref: 'Member' },
		requestId: { type: String, required: true },
		requestHash: { type: String, required: true },
		orderNumber: { type: String, required: true, unique: true },
		status: { type: String, enum: ['DEMO_CONFIRMED'], default: 'DEMO_CONFIRMED', required: true },
		paymentMethod: { type: String, enum: ['DEMO_VISA'], default: 'DEMO_VISA', required: true },
		isDemo: { type: Boolean, validate: (value: boolean) => value === true, default: true, required: true },
		currency: { type: String, enum: ['USD'], default: 'USD', required: true },
		items: { type: [item], required: true },
		shipping: { type: shipping, required: true },
		subtotalMinor: { type: Number, required: true },
		shippingMinor: { type: Number, required: true },
		totalMinor: { type: Number, required: true },
	},
	{ timestamps: true, collection: 'orders' },
);
OrderSchema.index({ memberId: 1, requestId: 1 }, { unique: true });
OrderSchema.index({ memberId: 1, createdAt: -1 });
export default OrderSchema;
