import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Notice, NoticePage } from '../../libs/dto/notice/notice';
import { NoticeInquiry, SaveNoticeInput } from '../../libs/dto/notice/notice.input';
import { MemberType } from '../../libs/enums/member.enum';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { NoticeService } from './notice.service';
@Resolver()
export class NoticeResolver {
  constructor(private readonly service: NoticeService) {}
  @Query(() => [Notice])
  getHomepageNotices() { return this.service.getHomepageNotices(); }
  @Query(() => NoticePage)
  getNotices(@Args('input') input: NoticeInquiry) { return this.service.getNotices(input); }
  @Roles(MemberType.ADMIN) @UseGuards(RolesGuard) @Query(() => NoticePage)
  getNoticesByAdmin(@Args('input') input: NoticeInquiry) { return this.service.getNotices(input, true); }
  @Roles(MemberType.ADMIN) @UseGuards(RolesGuard) @Mutation(() => Notice)
  saveNoticeByAdmin(@Args('input') input: SaveNoticeInput) { return this.service.saveNotice(input); }
}
