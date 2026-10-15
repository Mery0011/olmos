import { Field, Int, ObjectType } from '@nestjs/graphql';
import { NoticePublicationStatus } from '../../enums/notice-publication.enum';
@ObjectType()
export class Notice {
  @Field() _id: string;
  @Field() title: string;
  @Field() content: string;
  @Field(() => NoticePublicationStatus) status: NoticePublicationStatus;
  @Field() isPinned: boolean;
  @Field(() => Date, { nullable: true }) publishedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}
@ObjectType()
export class NoticePage {
  @Field(() => [Notice]) list: Notice[];
  @Field(() => Int) total: number;
}
