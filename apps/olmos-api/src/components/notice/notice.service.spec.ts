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

describe('Homepage notice publication', () => {
  const featured = { ...draft, showOnHomepage: true, homepageCategory: 'SPECIAL_OFFER', homepageSummary: ' Friday delivery ', homepageImage: '/img/events/olmos-friday.jpg', homepageTiming: ' Every Friday ', homepageOrder: 1 } as SaveNoticeInput;
  it('filters published opted-in cards by start/end boundaries and limits to three in stable order', async () => {
    const { service, notices, list } = setup();
    await service.getHomepageNotices();
    const match = notices.find.mock.calls[0][0];
    expect(match.status).toBe('PUBLISHED');
    expect(match.showOnHomepage).toBe(true);
    expect(match.homepageCategory.$in).toEqual(['NEW_COLLECTION', 'SPECIAL_OFFER', 'EXPERT_SESSION']);
    const now = match.$and[0].$or[1].homepageStartsAt.$lte;
    expect(now).toBeInstanceOf(Date);
    expect(match.$and).toEqual([
      { $or: [{ homepageStartsAt: null }, { homepageStartsAt: { $lte: now } }] },
      { $or: [{ homepageEndsAt: null }, { homepageEndsAt: { $gt: now } }] },
    ]);
    // Evaluate the actual database filter against representative fixtures, without a database.
    const sift = require('sift').default;
    const active = { status: 'PUBLISHED', showOnHomepage: true, homepageCategory: 'SPECIAL_OFFER' };
    const items = [active, { ...active, homepageStartsAt: now }, { ...active, homepageEndsAt: new Date(now.getTime() + 1) },
      { ...active, status: 'DRAFT' }, { ...active, status: 'ARCHIVED' }, { ...active, showOnHomepage: false },
      { ...active, homepageStartsAt: new Date(now.getTime() + 1) }, { ...active, homepageEndsAt: now },
      { ...active, homepageEndsAt: new Date(now.getTime() - 1) }, { title: 'Legacy notice' }];
    expect(items.filter(sift(match))).toEqual(items.slice(0, 3));
    expect(list.sort).toHaveBeenCalledWith({ homepageOrder: 1, publishedAt: -1, _id: -1 });
    expect(list.limit).toHaveBeenCalledWith(3);
  });
  it('saves trimmed homepage metadata while retaining draft status and explicit literal strings', async () => {
    const { service, notices } = setup();
    await service.saveNotice(featured);
    expect(notices.create.mock.calls[0][0]).toMatchObject({ status: 'DRAFT', showOnHomepage: true, homepageSummary: 'Friday delivery', homepageImage: featured.homepageImage, homepageTiming: 'Every Friday', homepageStartsAt: null, homepageEndsAt: null });
    notices.findOneAndUpdate.mockReturnValue(query({ _id: id }));
    await service.saveNotice({ ...featured, _id: id, homepageTiming: '$timing' });
    const values = notices.findOneAndUpdate.mock.calls[0][1][0].$set;
    expect(values.homepageTiming).toEqual({ $literal: '$timing' });
    expect(values.showOnHomepage).toEqual({ $literal: true });
  });
  it('preserves existing homepage metadata for older clients and allows explicit removal from homepage', async () => {
    const { service, notices } = setup();
    notices.findOneAndUpdate.mockReturnValue(query({ _id: id }));
    await service.saveNotice({ ...draft, _id: id });
    expect(notices.findOneAndUpdate.mock.calls[0][1][0].$set.showOnHomepage).toBeUndefined();
    await service.saveNotice({ ...draft, _id: id, showOnHomepage: false });
    expect(notices.findOneAndUpdate.mock.calls[1][1][0].$set.showOnHomepage).toEqual({ $literal: false });
  });
  it('rejects missing card fields, unsafe paths, fractional ordering and partial homepage settings', async () => {
    for (const changes of [
      { homepageImage: '' }, { homepageCategory: 'BAD' }, { homepageSummary: ' ' }, { homepageOrder: 1.5 },
      { homepageImage: 'https://example.com/tracker.png' }, { homepageImage: '/img/../secret.png' },
      { homepageImage: '/img/test.svg' }, { homepageSummary: 'x'.repeat(301) },
      { showOnHomepage: undefined },
    ]) await expect(setup().service.saveNotice({ ...featured, ...changes } as any)).rejects.toBeInstanceOf(BadRequestException);
  });
  it('rejects invalid/reversed/equal date windows but permits a valid scheduled window', async () => {
    const start = new Date('2026-10-20T00:00:00Z'), end = new Date('2026-10-21T00:00:00Z');
    for (const dates of [{ homepageStartsAt: end, homepageEndsAt: start }, { homepageStartsAt: start, homepageEndsAt: start }, { homepageEndsAt: new Date('invalid') }])
      await expect(setup().service.saveNotice({ ...featured, ...dates })).rejects.toBeInstanceOf(BadRequestException);
    const { service, notices } = setup();
    await service.saveNotice({ ...featured, homepageStartsAt: start, homepageEndsAt: end });
    expect(notices.create.mock.calls[0][0]).toMatchObject({ homepageStartsAt: start, homepageEndsAt: end });
  });
  it('keeps the curated query public and never grants write access', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, NoticeResolver.prototype.getHomepageNotices)).toBeUndefined();
    expect(Reflect.getMetadata('roles', NoticeResolver.prototype.saveNoticeByAdmin)).toEqual(['ADMIN']);
  });
});
