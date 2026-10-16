import { registerEnumType } from '@nestjs/graphql';
export enum NoticeHomepageCategory {
  NEW_COLLECTION = 'NEW_COLLECTION',
  SPECIAL_OFFER = 'SPECIAL_OFFER',
  EXPERT_SESSION = 'EXPERT_SESSION',
}
registerEnumType(NoticeHomepageCategory, { name: 'NoticeHomepageCategory' });
