import { Schema } from 'mongoose';
import { FaqCategoryStatus, FaqStatus } from '../enums/faq.enum';

export const FaqCategorySchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  normalizedName: { type: String, required: true, unique: true, select: false },
  status: { type: String, enum: FaqCategoryStatus, default: FaqCategoryStatus.ACTIVE, required: true },
  sortOrder: { type: Number, default: 0, min: 0, max: 100000, required: true },
}, { timestamps: true, collection: 'faqCategories' });

export const FaqSchema = new Schema({
  question: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
  answer: { type: String, required: true, trim: true, maxlength: 10000 },
  categoryId: { type: Schema.Types.ObjectId, ref: 'FaqCategory', required: true },
  status: { type: String, enum: FaqStatus, default: FaqStatus.DRAFT, required: true },
  sortOrder: { type: Number, default: 0, min: 0, max: 100000, required: true },
}, { timestamps: true, collection: 'faqs' });
FaqCategorySchema.index({ status: 1, sortOrder: 1, _id: 1 });
FaqSchema.index({ categoryId: 1, status: 1, sortOrder: 1, _id: 1 });
