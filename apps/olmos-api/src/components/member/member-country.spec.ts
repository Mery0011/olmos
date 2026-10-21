jest.mock('uuid', () => ({ v4: jest.fn() }));
import { model } from 'mongoose';
import { MemberService } from './member.service';
import { signupCountryFromPhone } from '../../libs/member-country';
import MemberSchema from '../../schemas/Member.model';

describe('Immutable signup phone country', () => {
  it('derives valid international and legacy Korean phone regions, leaving invalid/ambiguous numbers unknown', () => {
    expect(signupCountryFromPhone('+998 90 123 45 67')).toBe('UZ');
    expect(signupCountryFromPhone('+82 10 1234 5678')).toBe('KR');
    expect(signupCountryFromPhone('01012345678')).toBe('KR');
    expect(signupCountryFromPhone('+1 202 555 0123')).toBe('US');
    for (const value of ['', 'abc', '123', '+999123456789', 'call +998901234567', '+12025550123 ext. 5', '+80012345678']) {
      expect(signupCountryFromPhone(value)).toBeNull();
    }
  });
  it('derives on signup on the server even if the caller forges a different country', async () => {
    const db = {create: jest.fn(async input => ({...input}))};
    const service = new MemberService(db as any, {} as any, {
      hashPassword: jest.fn(async () => 'hashed'), createToken: jest.fn(async () => 'token'),
    } as any, {} as any, {} as any);
    const result = await service.signup({memberNick:'test', memberPhone:'+998901234567', memberPassword:'password', memberCountry:'KR'} as any);
    expect(result.memberCountry).toBe('UZ');
    expect(db.create).toHaveBeenCalledWith(expect.objectContaining({memberCountry:'UZ',memberPassword:'hashed'}));
  });
  it.each([false,true])('phone/profile updates cannot change signup country (admin=%s)', async admin => {
    const db = {findOneAndUpdate: jest.fn((_filter: unknown, _update: unknown) => ({exec: async () => ({memberCountry:'KR'})}))};
    const service = new MemberService(db as any, {} as any, {createToken:async () => 'token'} as any, {} as any, {} as any);
    const input:any = {_id:'owner', memberPhone:'+998901234567',memberCountry:'UZ'};
    const result=admin ? await service.updateMemberByAdmin(input) : await service.updateMember('owner' as any,input);
    expect(result.memberCountry).toBe('KR');
    expect(db.findOneAndUpdate.mock.calls[0][1]).toEqual({$set:{memberPhone:'+998901234567'}});
  });
  it('makes country write-once in the schema and leaves legacy members unknown without a migration', async () => {
    const MemberModel=model('SignupCountryContractTest',MemberSchema);
    const input={memberNick:'demo',memberPhone:'+821012345678',memberPassword:'hashed'};
    const doc=new MemberModel({...input,memberCountry:'KR'});
    await expect(doc.validate()).resolves.toBeUndefined();
    doc.isNew=false;
    doc.memberCountry='UZ';
    expect(doc.memberCountry).toBe('KR');
    expect(new MemberModel(input).memberCountry).toBeNull();
    await expect(new MemberModel({...input,memberCountry:'invalid'}).validate()).rejects.toThrow();
  });
});
