import { registerEnumType } from '@nestjs/graphql';
export enum NoticePublicationStatus { DRAFT = 'DRAFT', PUBLISHED = 'PUBLISHED', ARCHIVED = 'ARCHIVED' }
registerEnumType(NoticePublicationStatus, { name: 'NoticePublicationStatus' });
