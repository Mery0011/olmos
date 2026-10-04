import { Schema } from 'mongoose';
import { ProductMaterial, ProductKarat, ProductGender, ProductStatus, ProductType } from '../libs/enums/product.enum';

const ProductSchema = new Schema(
	{
		productMaterial: {
			type: String,
			enum: ProductMaterial,
			required: true,
		},

		productKarat: {
			type: String,
			enum: ProductKarat,
			required: true,
		},

		productGender: {
			type: String,
			enum: ProductGender,
			required: true,
		},

		productWeight: {
			type: Number,
			required: true,
		},

		productType: {
			type: String,
			enum: ProductType,
			required: true,
		},

		productStatus: {
			type: String,
			enum: ProductStatus,
			default: ProductStatus.ACTIVE,
		},

		productTitle: {
			type: String,
			required: true,
		},

		productPrice: {
			type: Number,
			required: true,
		},

		productViews: {
			type: Number,
			default: 0,
		},

		productLikes: {
			type: Number,
			default: 0,
		},

		productComments: {
			type: Number,
			default: 0,
		},

		productRank: {
			type: Number,
			default: 0,
		},

		productImages: {
			type: [String],
			required: true,
		},

		productDesc: {
			type: String,
		},

		memberId: {
			type: Schema.Types.ObjectId,
			required: true,
			ref: 'Member',
		},

		soldAt: {
			type: Date,
		},

		deletedAt: {
			type: Date,
		},

	},
	{ timestamps: true, collection: 'products' },
);

ProductSchema.index({ productType: 1, productMaterial: 1, productKarat: 1, productTitle: 1, productPrice: 1 }, { unique: true });

export default ProductSchema;
