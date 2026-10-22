import { escapeRegExp } from '../../libs/config';
import { BadRequestException, Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, ObjectId } from 'mongoose';
import { ExpertProductsInquiry, AllProductsInquiry, OrdinaryInquiry, ProductsInquiry, ProductInput } from '../../libs/dto/product/product.input';
import { Products, Product } from '../../libs/dto/product/product';
import { Direction, Message } from '../../libs/enums/common.enum';
import { ProductStatus } from '../../libs/enums/product.enum';
import { ViewGroup } from '../../libs/enums/view.enum';
import { StatisticModifier, T } from '../../libs/types/common';
import { ViewService } from '../view/view.service';
import { ProductUpdate } from '../../libs/dto/product/product.update';
import moment from 'moment';
import { lookupAuthMemberLiked, lookupMember, shapeIntoMongoObjectId } from '../../libs/config';
import { MemberService } from '../member/member.service';
import { LikeService } from '../like/like.service';
import { LikeInput } from '../../libs/dto/like/like.input';
import { LikeGroup } from '../../libs/enums/like.enum';

@Injectable()
export class ProductService {


    constructor(@InjectModel('Product') private readonly productModel: Model<Product>,
        private memberService: MemberService,
        private viewService: ViewService,
        private likeService: LikeService
    ) { }

    public async getCartProducts(productIds: string[]): Promise<Product[]> {
        if (!Array.isArray(productIds) || productIds.length < 1 || productIds.length > 50 ||
            productIds.some(id => typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id))) {
            throw new BadRequestException('Invalid shopping bag');
        }
        // Read current public catalog values without recording views or returning deleted products.
        return this.productModel.find({
            _id: { $in: productIds.map(shapeIntoMongoObjectId) },
            productStatus: { $in: [ProductStatus.ACTIVE, ProductStatus.SOLD] },
        }).lean().exec();
    }

    public async createProduct(input: ProductInput): Promise<Product> {
        try {
            const result = await this.productModel.create(input);
            await this.memberService.memberStatsEditor({
                _id: result.memberId,
                targetKey: 'memberProducts',
                modifier: 1,
            });
            return result;
        } catch (err) {
            throw new BadRequestException(Message.CREATE_FAILED);
        }
    }
    public async getProduct(memberId: ObjectId, productId: ObjectId): Promise<Product> {
        const search: T = {
            _id: productId,
            productStatus: ProductStatus.ACTIVE,
        };
        const targetProduct: Product | null = await this.productModel
            .findOne(search)
            .lean()
            .exec();
        if (!targetProduct) {
            throw new NotFoundException(Message.NO_DATA_FOUND);
        }
        if (memberId) {
            const viewInput = {
                memberId: memberId,
                viewRefId: productId,
                viewGroup: ViewGroup.PRODUCT,
            };
            const newView = await this.viewService.recordView(viewInput);

            if (newView) {
                await this.productStatsEditor({
                    _id: productId,
                    targetKey: 'productViews',
                    modifier: 1,
                });

                targetProduct.productViews++;
            }

            // meLiked
            const likeInput = {
                memberId: memberId,
                likeRefId: productId,
                likeGroup: LikeGroup.PRODUCT,
            };
            targetProduct.meLiked = await this.likeService.checkLikeExistence(likeInput);
        }

        targetProduct.memberData = await this.memberService.getMember(
            null,
            targetProduct.memberId,
        );

        return targetProduct;
    }


    public async updateProduct(memberId: ObjectId, input: ProductUpdate): Promise<Product> {
        const { productStatus } = input;
        let soldAt: Date | undefined, deletedAt: Date | undefined;
        const search: T = {
            _id: input._id,
            memberId: memberId,
            productStatus: ProductStatus.ACTIVE,
        };

        if (productStatus === ProductStatus.SOLD) soldAt = moment().toDate();
        else if (productStatus === ProductStatus.DELETE) deletedAt = moment().toDate();

        const result = await this.productModel
            .findOneAndUpdate(search, { $set: { ...this.buildProductUpdate(input), ...(soldAt ? { soldAt } : {}), ...(deletedAt ? { deletedAt } : {}) } }, {
                new: true,
            })
            .exec();
        if (!result) throw new NotFoundException(Message.UPDATE_FAILED);

        if (soldAt || deletedAt) {
            await this.memberService.memberStatsEditor({
                _id: memberId,
                targetKey: 'memberProducts',
                modifier: -1,
            });
        }

        return result;
    }

    public async getProducts(
        memberId: ObjectId,
        input: ProductsInquiry,
    ): Promise<Products> {
        const match: T = { productStatus: ProductStatus.ACTIVE };
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        this.shapeMatchQuery(match, input);

        const result = await this.productModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            // meLiked
                            lookupAuthMemberLiked(memberId),
                            lookupMember,
                            { $unwind: '$memberData' }, // [memberData] => memberData
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();

        return result[0] ?? { list: [], metaCounter: [] };
    }
    private shapeMatchQuery(match: T, input: ProductsInquiry): void {
        const {
            memberId,
            materialList,
            karatList,
            genderList,
            typeList,
            periodsRange,
            pricesRange,
            weightsRange,
            text,
        } = input.search;
        if (memberId) match.memberId = shapeIntoMongoObjectId(memberId);
        if (materialList && materialList.length) match.productMaterial = { $in: materialList };
        if (karatList && karatList.length) match.productKarat = { $in: karatList };
        if (genderList && genderList.length) match.productGender = { $in: genderList };
        if (typeList && typeList.length) match.productType = { $in: typeList };

        const priceBounds = this.rangeBounds(pricesRange);
        if (priceBounds) match.productPrice = priceBounds;
        if (periodsRange)
            match.createdAt = { $gte: periodsRange.start, $lte: periodsRange.end };
        const weightBounds = this.rangeBounds(weightsRange);
        if (weightBounds) match.productWeight = weightBounds;

        if (text) match.productTitle = { $regex: new RegExp(escapeRegExp(text), 'i') };
    }

    private rangeBounds(range?: { start?: number | null; end?: number | null }): T | undefined {
        const bounds: T = {};
        if (range?.start != null) bounds.$gte = range.start;
        if (range?.end != null) bounds.$lte = range.end;
        return Object.keys(bounds).length ? bounds : undefined;
    }
    public async getFavorites(memberId: ObjectId, input: OrdinaryInquiry): Promise<Products> {
        return await this.likeService.getFavoriteProducts(memberId, input);
    }

    public async getVisited(memberId: ObjectId, input: OrdinaryInquiry,): Promise<Products> {
        return await this.viewService.getVisitedProducts(memberId, input);
    }

    public async getExpertProducts(
        memberId: ObjectId,
        input: ExpertProductsInquiry,
    ): Promise<Products> {
        const { productStatus } = input.search;
        if (productStatus === ProductStatus.DELETE)
            throw new BadRequestException(Message.NOT_ALLOWED_REQUEST);

        const match: T = {
            memberId: memberId,
            productStatus: productStatus ?? { $ne: ProductStatus.DELETE },
        };
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        const result = await this.productModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            lookupMember,
                            { $unwind: '$memberData' },
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();

        return result[0] ?? { list: [], metaCounter: [] };
    }

    public async likeTargetProduct(memberId: ObjectId, likeRefId: ObjectId): Promise<Product> {
        const target: Product | null = await this.productModel
            .findOne({ _id: likeRefId, productStatus: ProductStatus.ACTIVE })
            .exec();
        if (!target) throw new NotFoundException(Message.NO_DATA_FOUND);
        const input: LikeInput = {
            memberId: memberId,
            likeRefId: likeRefId,
            likeGroup: LikeGroup.PRODUCT,
        };

        const modifier: number = await this.likeService.toggleLike(input);
        const result = await this.productStatsEditor({ _id: likeRefId, targetKey: 'productLikes', modifier: modifier });

        if (!result) throw new InternalServerErrorException(Message.SOMETHING_WENT_WRONG);
        return result;
    }

    public async getAllProductsByAdmin(input: AllProductsInquiry): Promise<Products> {
        const { productStatus, productTypeList } = input.search;
        const match: T = {};
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        if (productStatus) match.productStatus = productStatus;
        if (productTypeList) match.productType = { $in: productTypeList };

        const result = await this.productModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit }, // [product1, product2]
                            lookupMember, // memberData: [memberDataValue]
                            { $unwind: '$memberData' }, // memberData: memberDataValue
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();

        return result[0] ?? { list: [], metaCounter: [] };
    }
    public async updateProductByAdmin(input: ProductUpdate): Promise<Product> {
        const { productStatus } = input;
        let soldAt: Date | undefined, deletedAt: Date | undefined;
        const search: T = {
            _id: input._id,
            productStatus: ProductStatus.ACTIVE,
        };

        if (productStatus === ProductStatus.SOLD) soldAt = moment().toDate();
        else if (productStatus === ProductStatus.DELETE) deletedAt = moment().toDate();

        const result = await this.productModel
            .findOneAndUpdate(
                search,
                { $set: { ...this.buildProductUpdate(input), ...(soldAt ? { soldAt } : {}), ...(deletedAt ? { deletedAt } : {}) } },
                {
                    new: true,
                },
            )
            .exec();
        if (!result) throw new NotFoundException(Message.UPDATE_FAILED);

        if (soldAt || deletedAt) {
            await this.memberService.memberStatsEditor({
                _id: result.memberId,
                targetKey: 'memberProducts',
                modifier: -1,
            });
        }
        return result;
    }
    public async removeProductByAdmin(productId: ObjectId): Promise<Product> {
        const search: T = { _id: productId, productStatus: ProductStatus.DELETE };
        const result = await this.productModel.findOneAndDelete(search).exec();
        if (!result) throw new NotFoundException(Message.REMOVE_FAILED);

        return result;
    }
    private buildProductUpdate(input: ProductUpdate): T {
        const update: T = {};
        const fields: (keyof ProductUpdate)[] = [
            'productType', 'productStatus', 'productMaterial', 'productKarat',
            'productGender', 'productTitle', 'productPrice', 'productWeight',
            'productImages', 'productDesc',
        ];
        for (const field of fields) {
            if (Object.prototype.hasOwnProperty.call(input, field) && input[field] !== undefined) update[field] = input[field];
        }
        return update;
    }

    public async productStatsEditor(input: StatisticModifier): Promise<Product> {
        const { _id, targetKey, modifier } = input;

        const result = await this.productModel
            .findByIdAndUpdate(
                _id,
                { $inc: { [targetKey]: modifier } },
                { new: true, },
            )
            .exec();

        if (!result) {
            throw new NotFoundException(Message.NO_DATA_FOUND);
        }

        return result;
    }
}
