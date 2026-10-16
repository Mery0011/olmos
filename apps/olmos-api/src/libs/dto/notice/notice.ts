import { Field, Int, ObjectType } from '@nestjs/graphql';
import { NoticeHomepageCategory } from '../../enums/notice-homepage.enum';
import { NoticePublicationStatus } from '../../enums/notice-publication.enum';
@ObjectType()
export class Notice {
  @Field() _id: string;
  @Field() title: string;
  @Field() content: string;
  @Field(() => NoticePublicationStatus) status: NoticePublicationStatus;
  @Field() isPinned: boolean;
  @Field(() => Boolean, { nullable: true }) showOnHomepage?: boolean;
  @Field(() => NoticeHomepageCategory, { nullable: true }) homepageCategory?: NoticeHomepageCategory;
  @Field(() => String, { nullable: true }) homepageSummary?: string;
  @Field(() => String, { nullable: true }) homepageImage?: string;
  @Field(() => String, { nullable: true }) homepageTiming?: string;
  @Field(() => Int, { nullable: true }) homepageOrder?: number;
  @Field(() => Date, { nullable: true }) homepageStartsAt?: Date;
  @Field(() => Date, { nullable: true }) homepageEndsAt?: Date;
  @Field(() => Date, { nullable: true }) publishedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}
@ObjectType()
export class NoticePage {
  @Field(() => [Notice]) list: Notice[];
  @Field(() => Int) total: number;
}
