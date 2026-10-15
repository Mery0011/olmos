import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FaqSchema, FaqCategorySchema } from '../../libs/schemas/Faq.model';
import { AuthModule } from '../auth/auth.module';
import { FaqService } from './faq.service';
import { FaqResolver } from './faq.resolver';

@Module({
  imports: [AuthModule, MongooseModule.forFeature([{ name: 'Faq', schema: FaqSchema }, { name: 'FaqCategory', schema: FaqCategorySchema }])],
  providers: [FaqService, FaqResolver],
})
export class FaqModule {}
