import { Field, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsMongoId, IsOptional, Length, Matches, Max, Min } from 'class-validator';
import { FaqCategoryStatus, FaqStatus } from '../../enums/faq.enum';

@InputType()
export class SaveFaqCategoryInput {
  @IsOptional() @IsMongoId() @Field(() => String, { nullable: true }) _id?: string;
  @Length(2, 80) @Matches(/\S/) @Field() name: string;
  @IsEnum(FaqCategoryStatus) @Field(() => FaqCategoryStatus) status: FaqCategoryStatus;
  @IsInt() @Min(0) @Max(100000) @Field(() => Int) sortOrder: number;
}

@InputType()
export class SaveFaqInput {
  @IsOptional() @IsMongoId() @Field(() => String, { nullable: true }) _id?: string;
  @Length(3, 200) @Matches(/\S/) @Field() question: string;
  @Length(1, 10000) @Matches(/\S/) @Field() answer: string;
  @IsMongoId() @Field() categoryId: string;
  @IsEnum(FaqStatus) @Field(() => FaqStatus) status: FaqStatus;
  @IsInt() @Min(0) @Max(100000) @Field(() => Int) sortOrder: number;
}

@InputType()
export class FaqInquiry {
  @IsOptional() @IsMongoId() @Field(() => String, { nullable: true }) categoryId?: string;
  @IsOptional() @IsEnum(FaqStatus) @Field(() => FaqStatus, { nullable: true }) status?: FaqStatus;
  @IsOptional() @Length(0, 100) @Field(() => String, { nullable: true }) text?: string;
  @IsInt() @Min(1) @Max(100000) @Field(() => Int, { defaultValue: 1 }) page: number = 1;
  @IsInt() @Min(1) @Max(100) @Field(() => Int, { defaultValue: 20 }) limit: number = 20;
}
