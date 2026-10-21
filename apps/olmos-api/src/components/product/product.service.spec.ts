// Image UUID generation is unrelated to these catalog tests; isolate its ESM dependency.
jest.mock('uuid', () => ({ v4: jest.fn() }));

import { model, Types } from 'mongoose';
import { validate } from 'class-validator';
import ProductSchema from '../../schemas/Product.model';
import { ProductInput, ProductsInquiry } from '../../libs/dto/product/product.input';
import { ProductUpdate } from '../../libs/dto/product/product.update';
import { ProductGender, ProductKarat, ProductMaterial, ProductStatus, ProductType } from '../../libs/enums/product.enum';
import { ProductService } from './product.service';
import { LikeService } from '../like/like.service';
import { ViewService } from '../view/view.service';
import { LikeGroup } from '../../libs/enums/like.enum';
import { ViewGroup } from '../../libs/enums/view.enum';

const jewelry = {
    productType: ProductType.RING, productMaterial: ProductMaterial.YELLOW_GOLD,
    productKarat: ProductKarat.K18, productGender: ProductGender.FEMALE,
    productWeight: 2.75, productTitle: 'Gold ring', productPrice: 100,
    productImages: ['ring.jpg'], memberId: new Types.ObjectId(),
};

const aggregateModel = () => ({ aggregate: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([{ list: [], metaCounter: [] }]) }) });

describe('Product migration contract', () => {
    const ProductModel = model('ProductContractTest', ProductSchema);

    it('requires jewelry fields and preserves fractional grams and defaults', async () => {
        const document = new ProductModel(jewelry);
        expect(document.validateSync()).toBeUndefined();
        expect(document.productWeight).toBe(2.75);
        expect(document.productStatus).toBe(ProductStatus.ACTIVE);
        expect(ProductSchema.get('collection')).toBe('products');
        expect(ProductSchema.indexes()).toContainEqual([
            { productType: 1, productMaterial: 1, productKarat: 1, productTitle: 1, productPrice: 1 },
            expect.objectContaining({ unique: true }),
        ]);
        for (const field of ['productMaterial', 'productKarat', 'productGender', 'productWeight']) {
            const input = { ...jewelry, [field]: undefined };
            expect(new ProductModel(input).validateSync()?.errors[field]).toBeDefined();
            expect((await validate(Object.assign(new ProductInput(), input))).some(e => e.toString().includes(field))).toBe(true);
        }
        expect(await validate(Object.assign(new ProductInput(), jewelry))).toEqual([]);
        expect(await validate(Object.assign(new ProductUpdate(), { _id: jewelry.memberId }))).toEqual([]);
    });

    it('combines jewelry filters with inclusive weight, price, date and member filters', async () => {
        const storage = aggregateModel();
        const service = new ProductService(storage as any, {} as any, {} as any, {} as any);
        const start = new Date('2026-01-01');
        const end = new Date('2026-10-05');
        const input: ProductsInquiry = {
            page: 1, limit: 10, sort: 'productWeight', search: {
                materialList: [jewelry.productMaterial], karatList: [jewelry.productKarat],
                genderList: [jewelry.productGender], typeList: [jewelry.productType],
                weightsRange: { start: 1.25, end: 3.75 }, pricesRange: { start: 50, end: 200 },
                periodsRange: { start, end }, memberId: jewelry.memberId as any, text: 'ring',
            },
        };
        await service.getProducts(null as any, input);
        const pipeline = storage.aggregate.mock.calls[0][0];
        expect(pipeline[0].$match).toEqual({
            productStatus: ProductStatus.ACTIVE, memberId: jewelry.memberId,
            productMaterial: { $in: [jewelry.productMaterial] }, productKarat: { $in: [jewelry.productKarat] },
            productGender: { $in: [jewelry.productGender] }, productType: { $in: [jewelry.productType] },
            productWeight: { $gte: 1.25, $lte: 3.75 }, productPrice: { $gte: 50, $lte: 200 },
            createdAt: { $gte: start, $lte: end }, productTitle: { $regex: /ring/i },
        });
        expect(pipeline[1].$sort).toEqual({ productWeight: -1 });
    });

    it.each([
        ['minimum only', { start: 100 }, { start: 1.25 }, { $gte: 100 }, { $gte: 1.25 }],
        ['maximum only', { end: 200 }, { end: 2.75 }, { $lte: 200 }, { $lte: 2.75 }],
        ['zero limits', { start: 0 }, { end: 0 }, { $gte: 0 }, { $lte: 0 }],
        ['empty ranges', {}, {}, undefined, undefined],
        ['null bounds', { start: null, end: 200 }, { start: 1.25, end: null }, { $lte: 200 }, { $gte: 1.25 }],
        ['omitted ranges', undefined, undefined, undefined, undefined],
    ])('supports independent inclusive range bounds: %s', async (_label, pricesRange, weightsRange, priceMatch, weightMatch) => {
        const storage = aggregateModel();
        const service = new ProductService(storage as any, {} as any, {} as any, {} as any);
        await service.getProducts(null as any, { page: 1, limit: 10, search: { pricesRange, weightsRange } } as any);
        const match = storage.aggregate.mock.calls[0][0][0].$match;
        expect(match.productPrice).toEqual(priceMatch);
        expect(match.productWeight).toEqual(weightMatch);
    });

    it('uses product type filters for admin queries', async () => {
        const storage = aggregateModel();
        const service = new ProductService(storage as any, {} as any, {} as any, {} as any);
        await service.getAllProductsByAdmin({ page: 1, limit: 10, search: { productTypeList: [ProductType.RING], productStatus: ProductStatus.SOLD } });
        expect(storage.aggregate.mock.calls[0][0][0].$match).toEqual({ productType: { $in: [ProductType.RING] }, productStatus: ProductStatus.SOLD });
    });

    it.each(['favorites', 'visited'])('joins %s against products and preserves pagination', async mode => {
        const storage = aggregateModel();
        if (mode === 'favorites') await new LikeService(storage as any).getFavoriteProducts(jewelry.memberId as any, { page: 2, limit: 5 });
        else await new ViewService(storage as any).getVisitedProducts(jewelry.memberId as any, { page: 2, limit: 5 });
        const pipeline = storage.aggregate.mock.calls[0][0];
        expect(pipeline[0].$match).toEqual(mode === 'favorites'
            ? { likeGroup: LikeGroup.PRODUCT, memberId: jewelry.memberId }
            : { viewGroup: ViewGroup.PRODUCT, memberId: jewelry.memberId });
        expect(pipeline[2].$lookup.from).toBe('products');
        expect(pipeline[4].$facet.list.slice(0, 2)).toEqual([{ $skip: 5 }, { $limit: 5 }]);
    });
});
