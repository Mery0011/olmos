jest.mock('uuid', () => ({ v4: jest.fn() }));
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { MemberService } from './member.service';
import { MemberInput } from '../../libs/dto/member/member.input';
import { MemberUpdate } from '../../libs/dto/member/member.update';
import { MEMBER_PHONE_ERROR } from '../../libs/member-phone';

const invalidPhones: unknown[] = ['abc', '', '   ', '123', '+999123456789', 'call +998901234567', '+12025550123 ext. 5', '1-800-FLOWERS', 'x'.repeat(1000), null, 123456789, {}];
const validPhones = ['01012345678', '010 1234 5678', '+998 90 123 45 67', '+821012345678', '+1 (202) 555-0123'];
const signup = (memberPhone: unknown) => ({memberNick:'testuser',memberPassword:'password',memberPhone});

function setup() {
  const db = {
    create: jest.fn(async input => ({...input})),
    findOneAndUpdate: jest.fn((_filter: unknown, update: any) => ({exec: async () => ({...update.$set,memberCountry:'KR'})})),
  };
  const auth = {hashPassword:jest.fn(async ()=>'hashed'),createToken:jest.fn(async ()=>'token')};
  const service = new MemberService(db as any, {} as any, auth as any, {} as any, {} as any);
  return {service,db,auth};
}

describe('Backend member phone validation', () => {
  it('rejects invalid signup and update payloads through the same ValidationPipe as HTTP/GraphQL', async () => {
    const pipe = new ValidationPipe();
    for(const phone of invalidPhones) {
      await expect(pipe.transform(signup(phone),{type:'body',metatype:MemberInput})).rejects.toBeInstanceOf(BadRequestException);
      await expect(pipe.transform({_id:'owner',memberPhone:phone},{type:'body',metatype:MemberUpdate})).rejects.toBeInstanceOf(BadRequestException);
    }
    await expect(pipe.transform(signup(undefined),{type:'body',metatype:MemberInput})).rejects.toBeInstanceOf(BadRequestException);
  });
  it('accepts valid international and legacy Korean numbers while allowing an omitted update field', async () => {
    const pipe = new ValidationPipe();
    for(const phone of validPhones) {
      await expect(pipe.transform(signup(phone),{type:'body',metatype:MemberInput})).resolves.toMatchObject({memberPhone:phone});
      await expect(pipe.transform({_id:'owner',memberPhone:phone},{type:'body',metatype:MemberUpdate})).resolves.toMatchObject({memberPhone:phone});
    }
    await expect(pipe.transform({_id:'owner',memberNick:'newname'},{type:'body',metatype:MemberUpdate})).resolves.toMatchObject({memberNick:'newname'});
  });
  it('rejects invalid signup before password hashing, persistence or token creation even without a validation pipe', async () => {
    const {service,db,auth}=setup();
    for(const phone of [...invalidPhones,undefined]) {
      await expect(service.signup(signup(phone) as any)).rejects.toThrow(MEMBER_PHONE_ERROR);
    }
    expect(auth.hashPassword).not.toHaveBeenCalled();
    expect(db.create).not.toHaveBeenCalled();
    expect(auth.createToken).not.toHaveBeenCalled();
  });
  it.each([false,true])('rejects invalid profile phones before persistence, including null (admin=%s)', async admin => {
    const {service,db,auth}=setup();
    for(const phone of invalidPhones) {
      const input:any={_id:'owner',memberPhone:phone};
      const request=admin?service.updateMemberByAdmin(input):service.updateMember('owner' as any,input);
      await expect(request).rejects.toThrow(MEMBER_PHONE_ERROR);
    }
    expect(db.findOneAndUpdate).not.toHaveBeenCalled();
    expect(auth.createToken).not.toHaveBeenCalled();
  });
  it.each([false,true])('preserves valid phone representations and allows other profile edits (admin=%s)', async admin => {
    const {service,db}=setup();
    for(const phone of validPhones) {
      const input:any={_id:'owner',memberPhone:phone};
      const result=admin?await service.updateMemberByAdmin(input):await service.updateMember('owner' as any,input);
      expect(result.memberPhone).toBe(phone);
      expect(result.memberCountry).toBe('KR');
    }
    const input:any={_id:'owner',memberNick:'newname'};
    if(admin) await service.updateMemberByAdmin(input);else await service.updateMember('owner' as any,input);
    expect(db.findOneAndUpdate.mock.calls.at(-1)?.[1]).toEqual({$set:{memberNick:'newname'}});
  });
});
