import { Field, Int, ObjectType } from '@nestjs/graphql';
import { FaqCategoryStatus, FaqStatus } from '../../enums/faq.enum';

@ObjectType()
export class FaqCategory {
  @Field(() => String) _id: string;
  @Field() name: string;
  @Field(() => FaqCategoryStatus) status: FaqCategoryStatus;
  @Field(() => Int) sortOrder: number;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}

@ObjectType()
export class Faq {
  @Field(() => String) _id: string;
  @Field() question: string;
  @Field() answer: string;
  @Field(() => String) categoryId: string;
  @Field(() => FaqStatus) status: FaqStatus;
  @Field(() => Int) sortOrder: number;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}

@ObjectType()
export class FaqPage {
  @Field(() => [Faq]) list: Faq[];
  @Field(() => Int) total: number;
}
