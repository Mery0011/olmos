jest.mock('uuid', () => ({ v4: jest.fn() }));
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { model } from 'mongoose';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MemberService } from './member.service';
import { MemberUpdate } from '../../libs/dto/member/member.update';
import { ExpertSpecialty, MemberType } from '../../libs/enums/member.enum';
import MemberSchema from '../../schemas/Member.model';
function setup(role: MemberType = MemberType.EXPERT) {
  const member: any = { _id: 'owner', memberType: role, memberNick: 'Mery' };
  const db = { findOneAndUpdate: jest.fn((filter, update) => ({ exec: jest.fn(async () => {
    if (filter.memberType && filter.memberType !== member.memberType) return null;
    Object.assign(member, update.$set); return member;
  }) })) };
  const service = new MemberService(db as any, {} as any, { createToken: jest.fn(async () => 'token') } as any, {} as any, {} as any);
  return { service, db, member };
}
describe('Expert specialties', () => {
  it.each(Object.values(ExpertSpecialty))('persists %s without changing the expert role', async specialty => {
    const { service, db, member } = setup();
    await service.updateMember('owner' as any, { expertSpecialty: specialty });
    expect(member.expertSpecialty).toBe(specialty);
    expect(member.memberType).toBe(MemberType.EXPERT);
    expect(db.findOneAndUpdate.mock.calls[0][0]).toMatchObject({ _id: 'owner', memberType: 'EXPERT', memberStatus: 'ACTIVE' });
    expect(db.findOneAndUpdate.mock.calls[0][1]).toEqual({ $set: { expertSpecialty: specialty } });
  });
  it.each([MemberType.USER, MemberType.ADMIN])('cannot set a specialty on a stored %s profile', async role => {
    const { service, member } = setup(role);
    await expect(service.updateMember('owner' as any, { expertSpecialty: ExpertSpecialty.BRIDAL, memberType: MemberType.EXPERT })).rejects.toBeInstanceOf(NotFoundException);
    expect(member.expertSpecialty).toBeUndefined();
  });
  it('supports clearing a specialty while ordinary profile edits preserve it', async () => {
    const { service, member, db } = setup();
    member.expertSpecialty = ExpertSpecialty.EVERYDAY;
    await service.updateMember('owner' as any, { memberNick: 'New name' });
    expect(member.expertSpecialty).toBe(ExpertSpecialty.EVERYDAY);
    expect(db.findOneAndUpdate.mock.calls[0][0].memberType).toBeUndefined();
    await service.updateMember('owner' as any, { expertSpecialty: null });
    expect(member.expertSpecialty).toBeNull();
  });
  it('rejects unknown values before persistence, including admin writes', async () => {
    const { service, db } = setup();
    await expect(service.updateMember('owner' as any, { expertSpecialty: 'INVALID' } as any)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.updateMemberByAdmin({ _id: 'owner', expertSpecialty: 'INVALID' } as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(db.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it('restricts admin specialty changes to actual experts too', async () => {
    const { service } = setup(MemberType.USER);
    await expect(service.updateMemberByAdmin({ _id: 'owner', expertSpecialty: ExpertSpecialty.BRIDAL } as any)).rejects.toBeInstanceOf(NotFoundException);
  });
  it('validates DTO/schema values while existing members default to no specialty', async () => {
    expect(await validate(plainToInstance(MemberUpdate, { _id: 'owner', expertSpecialty: ExpertSpecialty.BRIDAL }))).toHaveLength(0);
    expect((await validate(plainToInstance(MemberUpdate, { _id: 'owner', expertSpecialty: 'wrong' }))).length).toBeGreaterThan(0);
    const MemberModel = model('ExpertSpecialtyContractTest', MemberSchema);
    const source = { memberNick: 'expert', memberPhone: 'test', memberPassword: 'not-a-real-password' };
    expect(new MemberModel(source).expertSpecialty).toBeNull();
    await expect(new MemberModel({ ...source, expertSpecialty: 'wrong' }).validate()).rejects.toThrow();
    await expect(new MemberModel({ ...source, expertSpecialty: ExpertSpecialty.BRIDAL }).validate()).resolves.toBeUndefined();
  });
});
