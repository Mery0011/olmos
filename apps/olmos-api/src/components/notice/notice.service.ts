import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Notice, NoticePage } from '../../libs/dto/notice/notice';
import { NoticeInquiry, SaveNoticeInput } from '../../libs/dto/notice/notice.input';
import { NoticePublicationStatus as Status } from '../../libs/enums/notice-publication.enum';
@Injectable()
export class NoticeService {
  constructor(@InjectModel('Notice') private readonly notices: Model<Notice>) {}
  private id(value: string): Types.ObjectId {
    if (!/^[a-f\d]{24}$/i.test(value)) throw new BadRequestException('Invalid notice identifier.');
    return new Types.ObjectId(value);
  }
  async getNotices(input: NoticeInquiry, admin = false): Promise<NoticePage> {
    const page = input.page ?? 1, limit = input.limit ?? 20;
    if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new BadRequestException('Invalid notice pagination.');
    const match: FilterQuery<Notice> = { status: admin ? (input.status ?? { $in: Object.values(Status) }) : Status.PUBLISHED };
    if (admin && input.text?.trim()) {
      const text = input.text.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      match.$or = [{ title: { $regex: text, $options: 'i' } }, { content: { $regex: text, $options: 'i' } }];
    }
    const [list, total] = await Promise.all([
      this.notices.find(match).sort({ isPinned: -1, publishedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean().exec(),
      this.notices.countDocuments(match).exec(),
    ]);
    return { list: list as unknown as Notice[], total };
  }
  async saveNotice(input: SaveNoticeInput): Promise<Notice> {
    if (!Object.values(Status).includes(input.status) || typeof input.isPinned !== 'boolean')
      throw new BadRequestException('Invalid notice status or pin setting.');
    const title = input.title.trim(), content = input.content.trim();
    if (title.length < 3 || title.length > 200 || !content || content.length > 20000)
      throw new BadRequestException('Enter a valid notice title and content.');
    const data = { title, content, status: input.status, isPinned: input.isPinned };
    if (!input._id) return await this.notices.create({ ...data, publishedAt: input.status === Status.PUBLISHED ? new Date() : null });
    // The conditional pipeline preserves the first publication date even with concurrent edits.
    const result = await this.notices.findOneAndUpdate(
      { _id: this.id(input._id), status: { $in: Object.values(Status) } },
      [{ $set: { title: { $literal: title }, content: { $literal: content }, status: { $literal: input.status }, isPinned: { $literal: input.isPinned },
        publishedAt: input.status === Status.PUBLISHED ? { $ifNull: ['$publishedAt', '$$NOW'] } : '$publishedAt' } }],
      { new: true },
    ).exec();
    if (!result) throw new NotFoundException('Notice not found.');
    return result;
  }
}
