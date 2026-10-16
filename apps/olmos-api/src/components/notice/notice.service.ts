import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Notice, NoticePage } from '../../libs/dto/notice/notice';
import { NoticeInquiry, SaveNoticeInput } from '../../libs/dto/notice/notice.input';
import { NoticeHomepageCategory } from '../../libs/enums/notice-homepage.enum';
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
  async getHomepageNotices(): Promise<Notice[]> {
    const now = new Date();
    return await this.notices.find({
      status: Status.PUBLISHED,
      showOnHomepage: true,
      homepageCategory: { $in: Object.values(NoticeHomepageCategory) },
      $and: [
        { $or: [{ homepageStartsAt: null }, { homepageStartsAt: { $lte: now } }] },
        { $or: [{ homepageEndsAt: null }, { homepageEndsAt: { $gt: now } }] },
      ],
    }).sort({ homepageOrder: 1, publishedAt: -1, _id: -1 }).limit(3).lean().exec() as unknown as Notice[];
  }
  private homepageSettings(input: SaveNoticeInput): Record<string, unknown> {
    const keys = ['showOnHomepage', 'homepageCategory', 'homepageSummary', 'homepageImage', 'homepageTiming', 'homepageOrder', 'homepageStartsAt', 'homepageEndsAt'] as const;
    if (!keys.some(key => input[key] !== undefined)) return {};
    if (typeof input.showOnHomepage !== 'boolean') throw new BadRequestException('Include the complete homepage settings.');
    const category = input.homepageCategory ?? null;
    const summary = input.homepageSummary?.trim() ?? '';
    const image = input.homepageImage?.trim() ?? '';
    const timing = input.homepageTiming?.trim() ?? '';
    const order = input.homepageOrder ?? 0;
    const startsAt = input.homepageStartsAt ?? null, endsAt = input.homepageEndsAt ?? null;
    if (category !== null && !Object.values(NoticeHomepageCategory).includes(category)) throw new BadRequestException('Invalid homepage category.');
    // Images are existing same-site assets or files from the existing upload workflow.
    if (image && !/^(?:\/img\/|uploads\/(?:product|member)\/)[a-zA-Z0-9_/-]+\.(?:png|jpg|jpeg|webp)$/i.test(image))
      throw new BadRequestException('Use a local image path.');
    if (image.includes('..') || summary.length > 300 || image.length > 500 || timing.length > 80 || !Number.isInteger(order) || order < 0 || order > 10000)
      throw new BadRequestException('Invalid homepage content or order.');
    if ([startsAt, endsAt].some(date => date !== null && (!(date instanceof Date) || !Number.isFinite(date.getTime()))) || (startsAt && endsAt && startsAt >= endsAt))
      throw new BadRequestException('Homepage end time must be after its start time.');
    if (input.showOnHomepage && (!category || !summary || !image)) throw new BadRequestException('Select a homepage category, image and summary.');
    return { showOnHomepage: input.showOnHomepage, homepageCategory: category, homepageSummary: summary, homepageImage: image, homepageTiming: timing, homepageOrder: order, homepageStartsAt: startsAt, homepageEndsAt: endsAt };
  }
  async saveNotice(input: SaveNoticeInput): Promise<Notice> {
    if (!Object.values(Status).includes(input.status) || typeof input.isPinned !== 'boolean')
      throw new BadRequestException('Invalid notice status or pin setting.');
    const title = input.title.trim(), content = input.content.trim();
    if (title.length < 3 || title.length > 200 || !content || content.length > 20000)
      throw new BadRequestException('Enter a valid notice title and content.');
    const homepage = this.homepageSettings(input);
    const data = { title, content, status: input.status, isPinned: input.isPinned, ...homepage };
    if (!input._id) return await this.notices.create({ ...data, publishedAt: input.status === Status.PUBLISHED ? new Date() : null });
    // The conditional pipeline preserves the first publication date even with concurrent edits.
    const result = await this.notices.findOneAndUpdate(
      { _id: this.id(input._id), status: { $in: Object.values(Status) } },
      [{ $set: { ...Object.fromEntries(Object.entries(homepage).map(([key, value]) => [key, { $literal: value }])), title: { $literal: title }, content: { $literal: content }, status: { $literal: input.status }, isPinned: { $literal: input.isPinned },
        publishedAt: input.status === Status.PUBLISHED ? { $ifNull: ['$publishedAt', '$$NOW'] } : '$publishedAt' } }],
      { new: true },
    ).exec();
    if (!result) throw new NotFoundException('Notice not found.');
    return result;
  }
}
