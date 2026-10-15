import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NoticeSchema } from '../../libs/schemas/Notice.model';
import { AuthModule } from '../auth/auth.module';
import { NoticeService } from './notice.service';
import { NoticeResolver } from './notice.resolver';
@Module({ imports: [AuthModule, MongooseModule.forFeature([{ name: 'Notice', schema: NoticeSchema }])], providers: [NoticeService, NoticeResolver] })
export class NoticeModule {}
