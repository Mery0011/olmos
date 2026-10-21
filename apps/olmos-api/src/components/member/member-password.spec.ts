jest.mock('uuid', () => ({ v4: jest.fn() }));
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { MemberService } from './member.service';
import { MemberUpdate } from '../../libs/dto/member/member.update';

async function setup() {
  const auth = new AuthService({} as any);
  const member: any = {
    _id:'owner',memberNick:'testuser',memberStatus:'ACTIVE',memberType:'USER',
    memberPassword:await auth.hashPassword('previous1'),
  };
  const hash = jest.spyOn(auth,'hashPassword');
  const token = jest.spyOn(auth,'createToken').mockResolvedValue('fixture-token');
  const db = {
    findOneAndUpdate:jest.fn((_filter: unknown,update: any)=>({exec:async()=>Object.assign(member,update.$set)})),
    findOne:jest.fn(()=>({select:()=>({exec:async()=>member})})),
  };
  const service = new MemberService(db as any, {} as any, auth, {} as any, {} as any);
  return {auth,member,hash,token,db,service};
}

describe('Password updates', () => {
  it.each([false,true])('stores a hash and supports login with the new password (admin=%s)',async admin=>{
    const {auth,member,hash,db,service}=await setup();
    const oldHash=member.memberPassword;
    const input:any={_id:'owner',memberPassword:'changed123',memberNick:'testuser'};
    if(admin)await service.updateMemberByAdmin(input);else await service.updateMember('owner' as any,input as any);
    const saved=db.findOneAndUpdate.mock.calls[0][1].$set.memberPassword;
    expect(hash).toHaveBeenCalledTimes(1);
    expect(hash).toHaveBeenCalledWith('changed123');
    expect(saved).not.toBe('changed123');
    expect(saved).not.toBe(oldHash);
    expect(input.memberPassword).toBe('changed123');
    expect(await auth.comparePasswords('changed123',saved)).toBe(true);
    await expect(service.login({memberNick:'testuser',memberPassword:'changed123'})).resolves.toMatchObject({accessToken:'fixture-token'});
    await expect(service.login({memberNick:'testuser',memberPassword:'previous1'})).rejects.toThrow();
  });
  it.each([false,true])('preserves the existing hash when password is omitted or undefined (admin=%s)',async admin=>{
    const {member,hash,db,service}=await setup();
    const oldHash=member.memberPassword;
    for(const input of [{_id:'owner',memberNick:'newname'},{_id:'owner',memberNick:'newname',memberPassword:undefined}]) {
      if(admin)await service.updateMemberByAdmin(input as any);else await service.updateMember('owner' as any,input as any);
    }
    expect(hash).not.toHaveBeenCalled();
    expect(member.memberPassword).toBe(oldHash);
    expect(db.findOneAndUpdate.mock.calls.every(call=>!Object.prototype.hasOwnProperty.call(call[1].$set,'memberPassword'))).toBe(true);
  });
  it.each([false,true])('rejects invalid passwords before persistence and token creation (admin=%s)',async admin=>{
    const {member,hash,token,db,service}=await setup();
    const oldHash=member.memberPassword;
    for(const password of [null,'','1234','x'.repeat(13),123456,{},oldHash]) {
      const input:any={_id:'owner',memberPassword:password};
      const operation=admin?service.updateMemberByAdmin(input):service.updateMember('owner' as any,input as any);
      await expect(operation).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(hash).not.toHaveBeenCalled();
    expect(db.findOneAndUpdate).not.toHaveBeenCalled();
    expect(token).not.toHaveBeenCalled();
    expect(member.memberPassword).toBe(oldHash);
  });
  it.each([false,true])('does not save a partial profile update if hashing fails (admin=%s)',async admin=>{
    const {member,hash,token,db,service}=await setup();
    const oldHash=member.memberPassword;
    hash.mockRejectedValueOnce(new Error('Hashing unavailable'));
    const input:any={_id:'owner',memberPassword:'changed123',memberNick:'newname'};
    const operation=admin?service.updateMemberByAdmin(input):service.updateMember('owner' as any,input as any);
    await expect(operation).rejects.toThrow('Hashing unavailable');
    expect(db.findOneAndUpdate).not.toHaveBeenCalled();
    expect(token).not.toHaveBeenCalled();
    expect(member.memberPassword).toBe(oldHash);
    expect(member.memberNick).toBe('testuser');
  });
  it('validates password updates through the existing ValidationPipe, rejecting explicit null',async()=>{
    const pipe=new ValidationPipe();
    for(const password of [null,'','1234','x'.repeat(13),123456,{}]) {
      await expect(pipe.transform({_id:'owner',memberPassword:password},{type:'body',metatype:MemberUpdate})).rejects.toBeInstanceOf(BadRequestException);
    }
    for(const password of ['12345','x'.repeat(12)]) {
      await expect(pipe.transform({_id:'owner',memberPassword:password},{type:'body',metatype:MemberUpdate})).resolves.toMatchObject({memberPassword:password});
    }
    await expect(pipe.transform({_id:'owner',memberNick:'newname'},{type:'body',metatype:MemberUpdate})).resolves.toMatchObject({memberNick:'newname'});
  });
  it('uses the same Unicode password length rules as the existing DTO',async()=>{
    const {auth,member,service}=await setup();
    const password='💎'.repeat(12);
    await expect(new ValidationPipe().transform({_id:'owner',memberPassword:password},{type:'body',metatype:MemberUpdate})).resolves.toMatchObject({memberPassword:password});
    await service.updateMember('owner' as any,{memberPassword:password});
    expect(await auth.comparePasswords(password,member.memberPassword)).toBe(true);
  });
});
