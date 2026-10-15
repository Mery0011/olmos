import 'reflect-metadata';
jest.mock('uuid', () => ({ v4: jest.fn() }));
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { model } from 'mongoose';
import { NoticeService } from './notice.service';
import { NoticeResolver } from './notice.resolver';
import { NoticePublicationStatus as Status } from '../../libs/enums/notice-publication.enum';
import { NoticeInquiry, SaveNoticeInput } from '../../libs/dto/notice/notice.input';
import { NoticeSchema } from '../../libs/schemas/Notice.model';
import { RolesGuard } from '../auth/guards/roles.guard';
const id = '1234567890abcdef12345678';
const draft = { title: ' New collection ', content: ' Coming soon. ', status: Status.DRAFT, isPinned: false };
function query(value: any) {
  const chain: any = { exec: jest.fn().mockResolvedValue(value) };
  for (const key of ['sort', 'skip', 'limit', 'lean']) chain[key] = jest.fn().mockReturnValue(chain);
  return chain;
}
function setup() {
  const list = query([]);
  const notices = { find: jest.fn().mockReturnValue(list), countDocuments: jest.fn().mockReturnValue(query(0)), create: jest.fn(async input => input), findOneAndUpdate: jest.fn().mockReturnValue(query(null)) };
  return { service: new NoticeService(notices as any), notices, list };
}
describe('Notice publication lifecycle', () => {
  it('forces public publication status and uses pinned/newest stable ordering', async () => {
    const { service, notices, list } = setup();
    await expect(service.getNotices({ page: 2, limit: 5, status: Status.DRAFT })).resolves.toEqual({ list: [], total: 0 });
    expect(notices.find).toHaveBeenCalledWith({ status: 'PUBLISHED' });
    expect(list.sort).toHaveBeenCalledWith({ isPinned: -1, publishedAt: -1, _id: -1 });
    expect(list.skip).toHaveBeenCalledWith(5);
  });
  it('excludes legacy records from admin lists and escapes literal search', async () => {
    const { service, notices } = setup();
    await service.getNotices({ page: 1, limit: 20 }, true);
    expect(notices.find.mock.calls[0][0]).toEqual({ status: { $in: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] } });
    await service.getNotices({ page: 1, limit: 20, status: Status.ARCHIVED, text: 'sale.*' }, true);
    expect(notices.find.mock.calls[1][0]).toEqual({ status: 'ARCHIVED', $or: [{ title: { $regex: 'sale\\.\\*', $options: 'i' } }, { content: { $regex: 'sale\\.\\*', $options: 'i' } }] });
  });
  it('rejects invalid pagination', async () => {
    for (const input of [{ page: 0, limit: 20 }, { page: 1, limit: 101 }, { page: 1.5, limit: 10 }])
      await expect(setup().service.getNotices(input)).rejects.toBeInstanceOf(BadRequestException);
  });
  it('whitelists and trims creation fields and sets publication date only for published records', async () => {
    const { service, notices } = setup();
    await service.saveNotice({ ...draft, publishedAt: new Date(0), memberId: id } as any);
    expect(notices.create).toHaveBeenLastCalledWith({ title: 'New collection', content: 'Coming soon.', status: 'DRAFT', isPinned: false, publishedAt: null });
    await service.saveNotice({ ...draft, status: Status.PUBLISHED });
    expect(notices.create.mock.calls[1][0].publishedAt).toBeInstanceOf(Date);
  });
  it('preserves the first publication timestamp atomically and treats text as literals', async () => {
    const { service, notices } = setup();
    notices.findOneAndUpdate.mockReturnValue(query({ _id: id }));
    await service.saveNotice({ ...draft, _id: id, status: Status.PUBLISHED, title: '$literal title' });
    const [filter, pipeline] = notices.findOneAndUpdate.mock.calls[0];
    expect(filter.status.$in).toEqual(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
    expect(pipeline[0].$set.publishedAt).toEqual({ $ifNull: ['$publishedAt', '$$NOW'] });
    expect(pipeline[0].$set.title).toEqual({ $literal: '$literal title' });
    await service.saveNotice({ ...draft, _id: id, status: Status.ARCHIVED });
    expect(notices.findOneAndUpdate.mock.calls[1][1][0].$set.publishedAt).toBe('$publishedAt');
  });
  it('rejects missing/legacy targets, invalid identifiers, blank text and invalid state', async () => {
    const { service } = setup();
    await expect(service.saveNotice({ ...draft, _id: id })).rejects.toBeInstanceOf(NotFoundException);
    for (const input of [{ ...draft, _id: 'bad' }, { ...draft, title: '  ' }, { ...draft, content: ' ' }, { ...draft, status: 'ACTIVE' }, { ...draft, isPinned: 'true' }])
      await expect(service.saveNotice(input as any)).rejects.toBeInstanceOf(BadRequestException);
  });
  it('validates DTO bounds and schema draft defaults without a database', async () => {
    expect(await validate(plainToInstance(SaveNoticeInput, draft))).toHaveLength(0);
    for (const input of [{ ...draft, content: 'x'.repeat(20001) }, { ...draft, title: '   ' }, { ...draft, isPinned: 'true' }, { ...draft, status: 'ACTIVE' }])
      expect((await validate(plainToInstance(SaveNoticeInput, input))).length).toBeGreaterThan(0);
    expect((await validate(plainToInstance(NoticeInquiry, { limit: 101 }))).length).toBeGreaterThan(0);
    const NoticeModel = model('NoticeContractTest', NoticeSchema);
    const document = new NoticeModel({ title: 'Notice title', content: 'Some text' });
    expect(document.status).toBe('DRAFT'); expect(document.isPinned).toBe(false); expect(document.publishedAt).toBeNull();
    await expect(document.validate()).resolves.toBeUndefined();
  });
});
describe('Notice admin authorization', () => {
  const methods = ['getNoticesByAdmin', 'saveNoticeByAdmin'] as const;
  it('guards every admin operation while leaving the public list accessible', () => {
    for (const name of methods) {
      expect(Reflect.getMetadata('roles', NoticeResolver.prototype[name])).toEqual(['ADMIN']);
      expect(Reflect.getMetadata(GUARDS_METADATA, NoticeResolver.prototype[name])).toContain(RolesGuard);
    }
    expect(Reflect.getMetadata(GUARDS_METADATA, NoticeResolver.prototype.getNotices)).toBeUndefined();
  });
  it.each(['USER', 'EXPERT'])('denies %s for all admin operations', async memberType => {
    const guard = new RolesGuard(new Reflector(), { verifyToken: async () => ({ memberType }) } as any);
    for (const name of methods) {
      const req = { headers: { authorization: 'Bearer test' }, body: {} };
      const ctx = { contextType: 'graphql', getHandler: () => NoticeResolver.prototype[name], getArgByIndex: () => ({ req }) };
      await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(ForbiddenException);
    }
  });
  it('allows ADMIN and rejects unauthenticated writes', async () => {
    const guard = new RolesGuard(new Reflector(), { verifyToken: async () => ({ memberType: 'ADMIN' }) } as any);
    const req = { headers: { authorization: 'Bearer test' }, body: {} };
    const ctx = { contextType: 'graphql', getHandler: () => NoticeResolver.prototype.saveNoticeByAdmin, getArgByIndex: () => ({ req }) };
    expect(await guard.canActivate(ctx)).toBe(true);
    req.headers = {} as any;
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(BadRequestException);
  });
});
