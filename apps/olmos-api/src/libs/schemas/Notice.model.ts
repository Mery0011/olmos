import { Schema } from 'mongoose';
import { NoticeHomepageCategory } from '../enums/notice-homepage.enum';
import { NoticePublicationStatus } from '../enums/notice-publication.enum';
// Legacy noticeCategory/noticeTitle records are retained but are not published by this module.
export const NoticeSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
  content: { type: String, required: true, trim: true, maxlength: 20000 },
  status: { type: String, enum: Object.values(NoticePublicationStatus), default: NoticePublicationStatus.DRAFT, required: true },
  isPinned: { type: Boolean, default: false, required: true },
  showOnHomepage: { type: Boolean, default: false },
  homepageCategory: { type: String, enum: Object.values(NoticeHomepageCategory), default: null },
  homepageSummary: { type: String, trim: true, maxlength: 300, default: '' },
  homepageImage: { type: String, trim: true, maxlength: 500, default: '' },
  homepageTiming: { type: String, trim: true, maxlength: 80, default: '' },
  homepageOrder: { type: Number, min: 0, max: 10000, default: 0 },
  homepageStartsAt: { type: Date, default: null },
  homepageEndsAt: { type: Date, default: null },
  publishedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'notices' });
NoticeSchema.index({ status: 1, isPinned: -1, publishedAt: -1, _id: -1 });

NoticeSchema.index({ status: 1, showOnHomepage: 1, homepageOrder: 1, publishedAt: -1 });
