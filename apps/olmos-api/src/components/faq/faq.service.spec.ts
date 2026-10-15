jest.mock('uuid', () => ({ v4: jest.fn() }));
import 'reflect-metadata';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { model, Types } from 'mongoose';
import { FaqService } from './faq.service';
import { FaqResolver } from './faq.resolver';
import { FaqCategoryStatus, FaqStatus } from '../../libs/enums/faq.enum';
import { FaqInquiry, SaveFaqInput, SaveFaqCategoryInput } from '../../libs/dto/faq/faq.input';
import { FaqSchema, FaqCategorySchema } from '../../libs/schemas/Faq.model';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MemberType } from '../../libs/enums/member.enum';

const id = '012345678901234567890123';
const query = (result: unknown) => {
 const q: any = { exec: jest.fn().mockResolvedValue(result) };
 for (const name of ['sort','skip','limit','lean','select']) q[name] = jest.fn().mockReturnValue(q);
 return q;
};
const setup = () => {
 const list = query([]), categoriesList = query([{ _id: new Types.ObjectId(id) }]);
 const faqs = { find: jest.fn().mockReturnValue(list), countDocuments: jest.fn().mockReturnValue(query(0)), create: jest.fn().mockImplementation(async value => value), findByIdAndUpdate: jest.fn().mockReturnValue(query(null)) };
 const categories = { find: jest.fn().mockReturnValue(categoriesList), findById: jest.fn().mockReturnValue(query({ _id: id, status: 'ACTIVE' })), create: jest.fn().mockImplementation(async value => value), findByIdAndUpdate: jest.fn().mockReturnValue(query(null)) };
 return { service: new FaqService(faqs as any, categories as any), faqs, categories, list };
};
const faqInput = { question: ' How do I find rings? ', answer: ' Open Products. ', categoryId: id, status: FaqStatus.DRAFT, sortOrder: 2 };

describe('FAQ content lifecycle', () => {
 it('forces published status and active category membership on public reads', async () => {
  const { service, faqs, categories } = setup();
  expect(await service.getFaqs({ page: 1, limit: 20, status: FaqStatus.DRAFT, categoryId: id })).toEqual({ list: [], total: 0 });
  expect(categories.find).toHaveBeenCalledWith({ status: 'ACTIVE', _id: new Types.ObjectId(id) });
  expect(faqs.find).toHaveBeenCalledWith({ status: 'PUBLISHED', categoryId: { $in: [new Types.ObjectId(id)] } });
 });
 it('returns no public FAQs when every category is archived', async () => {
  const { service, faqs, categories } = setup();categories.find.mockReturnValue(query([]));
  await service.getFaqs({ page: 1, limit: 20 });
  expect(faqs.find.mock.calls[0][0].categoryId).toEqual({ $in: [] });
 });
 it('filters categories for public clients but returns archived categories to admins', async () => {
  const { service, categories } = setup();await service.getCategories();await service.getCategories(true);
  expect(categories.find.mock.calls.map(c=>c[0])).toEqual([{ status: 'ACTIVE' }, {}]);
 });
 it('applies admin filters and stable pagination with literal search text', async () => {
  const { service, faqs, list } = setup();
  await service.getFaqs({ page: 2, limit: 5, status: FaqStatus.ARCHIVED, text: 'ring.*' }, true);
  expect(faqs.find.mock.calls[0][0]).toMatchObject({ status: 'ARCHIVED', $or: [{ question: { $regex: 'ring\\.\\*', $options: 'i' } }, { answer: { $regex: 'ring\\.\\*', $options: 'i' } }] });
  expect(list.skip).toHaveBeenCalledWith(5);expect(list.limit).toHaveBeenCalledWith(5);expect(list.sort).toHaveBeenCalledWith({ sortOrder: 1, _id: 1 });
 });
 it('rejects invalid IDs and unbounded pagination', async () => {
  const { service } = setup();
  await expect(service.getFaqs({ categoryId: 'bad', page: 1, limit: 20 })).rejects.toBeInstanceOf(BadRequestException);
  await expect(service.getFaqs({ page: 0, limit: 20 })).rejects.toBeInstanceOf(BadRequestException);
  await expect(service.getFaqs({ page: 1, limit: 101 })).rejects.toBeInstanceOf(BadRequestException);
 });
 it('requires an existing category and prevents publishing in archived categories', async () => {
  const { service, categories, faqs } = setup();categories.findById.mockReturnValue(query(null));
  await expect(service.saveFaq(faqInput)).rejects.toThrow('Choose an existing');
  categories.findById.mockReturnValue(query({ status: 'ARCHIVED' }));
  await expect(service.saveFaq({ ...faqInput, status: FaqStatus.PUBLISHED })).rejects.toThrow('Activate this category');
  expect(faqs.create).not.toHaveBeenCalled();
  await expect(service.saveFaq(faqInput)).resolves.toMatchObject({ status: 'DRAFT' });
 });
 it('trims text and ignores unapproved write fields', async () => {
  const { service, faqs } = setup();await service.saveFaq({ ...faqInput, createdAt: new Date(0), $set: { status: 'PUBLISHED' } } as any);
  expect(faqs.create).toHaveBeenCalledWith({ question: 'How do I find rings?', answer: 'Open Products.', categoryId: new Types.ObjectId(id), status: 'DRAFT', sortOrder: 2 });
 });
 it('updates/archives records without deleting them and reports missing targets', async () => {
  const { service, faqs } = setup();
  await expect(service.saveFaq({ ...faqInput, _id: id, status: FaqStatus.ARCHIVED })).rejects.toBeInstanceOf(NotFoundException);
  expect(faqs.findByIdAndUpdate.mock.calls[0][1].$set.status).toBe('ARCHIVED');
  expect(faqs.findByIdAndUpdate.mock.calls[0][2]).toEqual({ new: true, runValidators: true });
 });
 it('normalizes category names and translates duplicate key conflicts', async () => {
  const { service, categories } = setup();const input = { name: ' Jewelry Care ', status: FaqCategoryStatus.ACTIVE, sortOrder: 0 };
  await service.saveCategory(input);expect(categories.create).toHaveBeenCalledWith({ name: 'Jewelry Care', normalizedName: 'jewelry care', status: 'ACTIVE', sortOrder: 0 });
  categories.create.mockRejectedValue({ code: 11000 });await expect(service.saveCategory(input)).rejects.toBeInstanceOf(ConflictException);
 });
 it('validates input lengths, whitespace, statuses and integer ordering', async () => {
  for (const value of [{ ...faqInput, answer: '   ' }, { ...faqInput, question: 'x'.repeat(201) }, { ...faqInput, status: 'ACTIVE' }, { ...faqInput, sortOrder: -1 }, { ...faqInput, categoryId: 'not-an-id' }]) {
   expect((await validate(plainToInstance(SaveFaqInput, value))).length).toBeGreaterThan(0);
  }
  expect(await validate(plainToInstance(SaveFaqInput, faqInput))).toHaveLength(0);
  expect((await validate(plainToInstance(SaveFaqCategoryInput, { name: ' ', status: 'ACTIVE', sortOrder: .5 }))).length).toBeGreaterThan(0);
  expect((await validate(plainToInstance(FaqInquiry, { limit: 101 }))).length).toBeGreaterThan(0);
 });
 it('uses draft/category defaults and validates Mongo schemas without a database', async () => {
  const FaqModel=model('FaqContractTest',FaqSchema), CategoryModel=model('FaqCategoryContractTest',FaqCategorySchema);
  const faq=new FaqModel({ question:'Find a ring?',answer:'Open Products.',categoryId:id });
  expect(faq.status).toBe('DRAFT');await expect(faq.validate()).resolves.toBeUndefined();
  await expect(new CategoryModel({name:'Care',normalizedName:'care',status:'INVALID'}).validate()).rejects.toThrow();
 });
});

describe('FAQ admin authorization', () => {
 const methods=['getFaqCategoriesByAdmin','getFaqsByAdmin','saveFaqCategoryByAdmin','saveFaqByAdmin'] as const;
 it('guards all admin reads and writes with ADMIN metadata',()=>{
  for(const name of methods){const method=FaqResolver.prototype[name];expect(Reflect.getMetadata('roles',method)).toEqual(['ADMIN']);expect(Reflect.getMetadata(GUARDS_METADATA,method)).toContain(RolesGuard);}
  expect(Reflect.getMetadata(GUARDS_METADATA,FaqResolver.prototype.getFaqs)).toBeUndefined();
 });
 it.each([MemberType.USER,MemberType.EXPERT])('rejects %s on every admin operation',async role=>{
  const guard=new RolesGuard(new Reflector(),{verifyToken:async()=>({memberType:role})} as any);
  for(const name of methods){const request={headers:{authorization:'Bearer test'},body:{}};const context={contextType:'graphql',getHandler:()=>FaqResolver.prototype[name],getArgByIndex:()=>({req:request})};await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);}
 });
 it('allows ADMIN and rejects a missing authorization header',async()=>{
  const guard=new RolesGuard(new Reflector(),{verifyToken:async()=>({memberType:'ADMIN'})} as any);
  const request={headers:{authorization:'Bearer test'},body:{}};const context={contextType:'graphql',getHandler:()=>FaqResolver.prototype.saveFaqByAdmin,getArgByIndex:()=>({req:request})};expect(await guard.canActivate(context)).toBe(true);
  request.headers={} as any;await expect(guard.canActivate(context)).rejects.toBeInstanceOf(BadRequestException);
 });
});
