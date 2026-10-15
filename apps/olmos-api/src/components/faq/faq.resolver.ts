import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { FaqService } from './faq.service';
import { Faq, FaqCategory, FaqPage } from '../../libs/dto/faq/faq';
import { FaqInquiry, SaveFaqCategoryInput, SaveFaqInput } from '../../libs/dto/faq/faq.input';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MemberType } from '../../libs/enums/member.enum';

@Resolver()
export class FaqResolver {
  constructor(private readonly service: FaqService) {}

  @Query(() => [FaqCategory])
  getFaqCategories() { return this.service.getCategories(); }

  @Query(() => FaqPage)
  getFaqs(@Args('input') input: FaqInquiry) { return this.service.getFaqs(input); }

  @Roles(MemberType.ADMIN) @UseGuards(RolesGuard)
  @Query(() => [FaqCategory])
  getFaqCategoriesByAdmin() { return this.service.getCategories(true); }

  @Roles(MemberType.ADMIN) @UseGuards(RolesGuard)
  @Query(() => FaqPage)
  getFaqsByAdmin(@Args('input') input: FaqInquiry) { return this.service.getFaqs(input, true); }

  @Roles(MemberType.ADMIN) @UseGuards(RolesGuard)
  @Mutation(() => FaqCategory)
  saveFaqCategoryByAdmin(@Args('input') input: SaveFaqCategoryInput) { return this.service.saveCategory(input); }

  @Roles(MemberType.ADMIN) @UseGuards(RolesGuard)
  @Mutation(() => Faq)
  saveFaqByAdmin(@Args('input') input: SaveFaqInput) { return this.service.saveFaq(input); }
}
