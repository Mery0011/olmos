import { registerEnumType } from '@nestjs/graphql';

export enum FaqStatus { DRAFT = 'DRAFT', PUBLISHED = 'PUBLISHED', ARCHIVED = 'ARCHIVED' }
export enum FaqCategoryStatus { ACTIVE = 'ACTIVE', ARCHIVED = 'ARCHIVED' }
registerEnumType(FaqStatus, { name: 'FaqStatus' });
registerEnumType(FaqCategoryStatus, { name: 'FaqCategoryStatus' });
