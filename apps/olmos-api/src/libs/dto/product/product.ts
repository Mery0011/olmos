import type { ObjectId } from "mongoose";
import { Field, Int, ObjectType } from "@nestjs/graphql";
import { ProductMaterial, ProductKarat, ProductGender, ProductStatus, ProductType } from "../../enums/product.enum";
import { Member, TotalCounter } from "../member/member";
import { MeLiked } from "../like/like";

@ObjectType()
export class Product {
    @Field(() => ProductMaterial)
    productMaterial: ProductMaterial;

    @Field(() => ProductKarat)
    productKarat: ProductKarat;

    @Field(() => ProductGender)
    productGender: ProductGender;

    @Field(() => Number)
    productWeight: number;

    @Field(() => String)
    _id!: ObjectId;

    @Field(() => ProductType)
    productType: ProductType;

    @Field(() => ProductStatus)
    productStatus: ProductStatus;

    @Field(() => String)
    productTitle: string;

    @Field(() => Number)
    productPrice: number;

    @Field(() => Int)
    productViews: number;

    @Field(() => Int)
    productLikes: number;

    @Field(() => Int)
    productComments: number;

    @Field(() => Int)
    productRank: number;

    @Field(() => [String])
    productImages: string[];

    @Field(() => String, { nullable: true })
    productDesc?: string;

    @Field(() => String)
    memberId: ObjectId;

    @Field(() => Date, { nullable: true })
    soldAt?: Date;

    @Field(() => Date, { nullable: true })
    deletedAt?: Date;

    @Field(() => Date)
    createdAt?: Date;

    @Field(() => Date)
    updatedAt?: Date;

    /**from aggregation */

    @Field(() => [MeLiked], { nullable: true })
    meLiked?: MeLiked[];

    @Field(() => Member, { nullable: true })
    memberData?: Member;

}
@ObjectType()
export class Products {
    @Field(() => [Product])
    list: Product[];

    @Field(() => [TotalCounter], { nullable: true })
    metaCounter: TotalCounter[];
}
