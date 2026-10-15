import { Schema } from 'mongoose';
import { NoticePublicationStatus } from '../enums/notice-publication.enum';
// Legacy noticeCategory/noticeTitle records are retained but are not published by this module.
export const NoticeSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
  content: { type: String, required: true, trim: true, maxlength: 20000 },
  status: { type: String, enum: Object.values(NoticePublicationStatus), default: NoticePublicationStatus.DRAFT, required: true },
  isPinned: { type: Boolean, default: false, required: true },
  publishedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'notices' });
NoticeSchema.index({ status: 1, isPinned: -1, publishedAt: -1, _id: -1 });
