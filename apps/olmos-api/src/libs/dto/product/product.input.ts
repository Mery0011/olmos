import { Field, InputType, Int } from '@nestjs/graphql';
import { IsIn, IsNotEmpty, IsOptional, Length, Min } from 'class-validator';
import {
    ProductMaterial, ProductKarat, ProductGender,
    ProductStatus,
    ProductType,
} from '../../enums/product.enum';
import { ObjectId } from 'mongoose';
import { availableProductSorts } from '../../config';
import { Direction } from '../../enums/common.enum';

@InputType()
export class ProductInput {
    @IsNotEmpty()
    @Field(() => ProductMaterial)
    productMaterial: ProductMaterial;

    @IsNotEmpty()
    @Field(() => ProductKarat)
    productKarat: ProductKarat;

    @IsNotEmpty()
    @Field(() => ProductGender)
    productGender: ProductGender;

    @IsNotEmpty()
    @Field(() => Number)
    productWeight: number;

    @IsNotEmpty()
    @Field(() => ProductType)
    productType: ProductType;

    @IsNotEmpty()
    @Length(3, 100)
    @Field(() => String)
    productTitle: string;

    @IsNotEmpty()
    @Field(() => Number)
    productPrice: number;

    @IsNotEmpty()
    @Field(() => [String])
    productImages: string[];

    @IsOptional()
    @Length(5, 500)
    @Field(() => String, { nullable: true })
    productDesc?: string;

    memberId?: ObjectId;

}

@InputType()
export class PricesRange {
    @Field(() => Int, { nullable: true })
    start?: number;

    @Field(() => Int, { nullable: true })
    end?: number;
}

@InputType()
export class WeightsRange {
    @Field(() => Number, { nullable: true })
    start?: number;

    @Field(() => Number, { nullable: true })
    end?: number;
}

@InputType()
export class PeriodsRange {
    @Field(() => Date)
    start: Date;

    @Field(() => Date)
    end: Date;
}

@InputType()
class PISearch {
    @IsOptional()
    @Field(() => [ProductMaterial], { nullable: true })
    materialList?: ProductMaterial[];

    @IsOptional()
    @Field(() => [ProductKarat], { nullable: true })
    karatList?: ProductKarat[];

    @IsOptional()
    @Field(() => [ProductGender], { nullable: true })
    genderList?: ProductGender[];

    @IsOptional()
    @Field(() => String, { nullable: true })
    memberId?: ObjectId;

    @IsOptional()
    @Field(() => [ProductType], { nullable: true })
    typeList?: ProductType[];

    @IsOptional()
    @Field(() => PricesRange, { nullable: true })
    pricesRange?: PricesRange;

    @IsOptional()
    @Field(() => PeriodsRange, { nullable: true })
    periodsRange?: PeriodsRange;

    @IsOptional()
    @Field(() => WeightsRange, { nullable: true })
    weightsRange?: WeightsRange;

    @IsOptional()
    @Field(() => String, { nullable: true })
    text?: string;
}

@InputType()
export class ProductsInquiry {
    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    page: number;

    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    limit: number;

    @IsOptional()
    @IsIn(availableProductSorts)
    @Field(() => String, { nullable: true })
    sort?: string;

    @IsOptional()
    @Field(() => Direction, { nullable: true })
    direction?: Direction;

    @IsNotEmpty()
    @Field(() => PISearch)
    search: PISearch;
}
@InputType()
class APISearch {
    @IsOptional()
    @Field(() => ProductStatus, { nullable: true })
    productStatus?: ProductStatus;
}

@InputType()
export class ExpertProductsInquiry {
    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    page: number;

    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    limit: number;

    @IsOptional()
    @IsIn(availableProductSorts)
    @Field(() => String, { nullable: true })
    sort?: string;

    @IsOptional()
    @Field(() => Direction, { nullable: true })
    direction?: Direction;

    @IsNotEmpty()
    @Field(() => APISearch)
    search: APISearch;
}

@InputType()
class ALPISearch {
    @IsOptional()
    @Field(() => ProductStatus, { nullable: true })
    productStatus?: ProductStatus;

    @IsOptional()
    @Field(() => [ProductType], { nullable: true })
    productTypeList?: ProductType[];
}

@InputType()
export class AllProductsInquiry {
    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    page: number;

    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    limit: number;

    @IsOptional()
    @IsIn(availableProductSorts)
    @Field(() => String, { nullable: true })
    sort?: string;

    @IsOptional()
    @Field(() => Direction, { nullable: true })
    direction?: Direction;

    @IsNotEmpty()
    @Field(() => ALPISearch)
    search: ALPISearch;
}
@InputType()
export class OrdinaryInquiry {
    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    page: number;

    @IsNotEmpty()
    @Min(1)
    @Field(() => Int)
    limit: number;
}
