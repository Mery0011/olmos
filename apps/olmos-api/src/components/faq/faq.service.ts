import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Faq, FaqCategory, FaqPage } from '../../libs/dto/faq/faq';
import { FaqInquiry, SaveFaqCategoryInput, SaveFaqInput } from '../../libs/dto/faq/faq.input';
import { FaqCategoryStatus, FaqStatus } from '../../libs/enums/faq.enum';

@Injectable()
export class FaqService {
  constructor(
    @InjectModel('Faq') private readonly faqs: Model<Faq>,
    @InjectModel('FaqCategory') private readonly categories: Model<FaqCategory>,
  ) {}

  private id(value: string): Types.ObjectId {
    if (!/^[a-f\d]{24}$/i.test(value)) throw new BadRequestException('Invalid FAQ identifier.');
    return new Types.ObjectId(value);
  }

  getCategories(admin = false): Promise<FaqCategory[]> {
    return this.categories.find(admin ? {} : { status: FaqCategoryStatus.ACTIVE })
      .sort({ sortOrder: 1, _id: 1 }).lean().exec() as unknown as Promise<FaqCategory[]>;
  }

  async getFaqs(input: FaqInquiry, admin = false): Promise<FaqPage> {
    const page = input.page ?? 1, limit = input.limit ?? 20;
    if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new BadRequestException('Invalid FAQ pagination.');
    const match: FilterQuery<Faq> = {};
    if (admin) {
      if (input.categoryId) match.categoryId = this.id(input.categoryId);
      if (input.status) match.status = input.status;
      if (input.text?.trim()) {
        const text = input.text.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        match.$or = [{ question: { $regex: text, $options: 'i' } }, { answer: { $regex: text, $options: 'i' } }];
      }
    } else {
      // Public clients cannot override publication status or access archived categories.
      match.status = FaqStatus.PUBLISHED;
      const categoryMatch: FilterQuery<FaqCategory> = { status: FaqCategoryStatus.ACTIVE };
      if (input.categoryId) categoryMatch._id = this.id(input.categoryId);
      const active = await this.categories.find(categoryMatch).select('_id').lean().exec();
      match.categoryId = { $in: active.map(category => category._id) };
    }
    const [list, total] = await Promise.all([
      this.faqs.find(match).sort({ sortOrder: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean().exec(),
      this.faqs.countDocuments(match).exec(),
    ]);
    return { list: list as unknown as Faq[], total };
  }

  async saveCategory(input: SaveFaqCategoryInput): Promise<FaqCategory> {
    const name = input.name.trim();
    if (name.length < 2) throw new BadRequestException('Category name must contain at least 2 characters.');
    const data = { name, normalizedName: name.toLowerCase(), status: input.status, sortOrder: input.sortOrder };
    try {
      if (!input._id) return await this.categories.create(data);
      const result = await this.categories.findByIdAndUpdate(this.id(input._id), { $set: data }, { new: true, runValidators: true }).exec();
      if (!result) throw new NotFoundException('FAQ category not found.');
      return result;
    } catch (error) {
      if (error?.code === 11000) throw new ConflictException('A category with this name already exists.');
      throw error;
    }
  }

  async saveFaq(input: SaveFaqInput): Promise<Faq> {
    const categoryId = this.id(input.categoryId);
    const category = await this.categories.findById(categoryId).lean().exec();
    if (!category) throw new BadRequestException('Choose an existing FAQ category.');
    if (input.status === FaqStatus.PUBLISHED && category.status !== FaqCategoryStatus.ACTIVE)
      throw new BadRequestException('Activate this category before publishing its FAQ.');
    const question = input.question.trim(), answer = input.answer.trim();
    if (question.length < 3 || !answer) throw new BadRequestException('Question and answer cannot be blank.');
    const data = { question, answer, categoryId, status: input.status, sortOrder: input.sortOrder };
    if (!input._id) return await this.faqs.create(data);
    const result = await this.faqs.findByIdAndUpdate(this.id(input._id), { $set: data }, { new: true, runValidators: true }).exec();
    if (!result) throw new NotFoundException('FAQ not found.');
    return result;
  }
}
