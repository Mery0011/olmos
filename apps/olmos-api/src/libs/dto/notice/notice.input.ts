import { Field, InputType, Int } from '@nestjs/graphql';
import { IsBoolean, IsDate, IsEnum, IsInt, IsMongoId, IsOptional, Length, Matches, Max, Min } from 'class-validator';
import { NoticeHomepageCategory } from '../../enums/notice-homepage.enum';
import { NoticePublicationStatus } from '../../enums/notice-publication.enum';
@InputType()
export class SaveNoticeInput {
  @IsOptional() @IsMongoId() @Field(() => String, { nullable: true }) _id?: string;
  @Length(3, 200) @Matches(/\S/) @Field() title: string;
  @Length(1, 20000) @Matches(/\S/) @Field() content: string;
  @IsEnum(NoticePublicationStatus) @Field(() => NoticePublicationStatus) status: NoticePublicationStatus;
  @IsBoolean() @Field() isPinned: boolean;
  @IsOptional() @IsBoolean() @Field(() => Boolean, { nullable: true }) showOnHomepage?: boolean;
  @IsOptional() @IsEnum(NoticeHomepageCategory) @Field(() => NoticeHomepageCategory, { nullable: true }) homepageCategory?: NoticeHomepageCategory;
  @IsOptional() @Length(0, 300) @Field(() => String, { nullable: true }) homepageSummary?: string;
  @IsOptional() @Length(0, 500) @Field(() => String, { nullable: true }) homepageImage?: string;
  @IsOptional() @Length(0, 80) @Field(() => String, { nullable: true }) homepageTiming?: string;
  @IsOptional() @IsInt() @Min(0) @Max(10000) @Field(() => Int, { nullable: true }) homepageOrder?: number;
  @IsOptional() @IsDate() @Field(() => Date, { nullable: true }) homepageStartsAt?: Date;
  @IsOptional() @IsDate() @Field(() => Date, { nullable: true }) homepageEndsAt?: Date;
}
@InputType()
export class NoticeInquiry {
  @IsOptional() @IsEnum(NoticePublicationStatus) @Field(() => NoticePublicationStatus, { nullable: true }) status?: NoticePublicationStatus;
  @IsOptional() @Length(0, 100) @Field(() => String, { nullable: true }) text?: string;
  @IsInt() @Min(1) @Max(100000) @Field(() => Int, { defaultValue: 1 }) page: number = 1;
  @IsInt() @Min(1) @Max(100) @Field(() => Int, { defaultValue: 20 }) limit: number = 20;
}
