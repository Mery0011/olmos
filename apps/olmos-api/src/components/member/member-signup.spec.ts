jest.mock('uuid', () => ({ v4: jest.fn() }));

import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { MemberService } from './member.service';
import { MemberInput } from '../../libs/dto/member/member.input';
import { MemberType } from '../../libs/enums/member.enum';

const input = (memberType?: unknown) => ({
    memberNick: 'testuser', memberPassword: 'password', memberPhone: '+998901234567', memberType,
});

function setup() {
    const db = { create: jest.fn(async data => ({ ...data })) };
    const auth = { hashPassword: jest.fn(async () => 'hashed'), createToken: jest.fn(async () => 'token') };
    const service = new MemberService(db as any, {} as any, auth as any, {} as any, {} as any);
    return { db, auth, service };
}

describe('Public signup roles', () => {
    it('rejects ADMIN and unknown roles in the real validation pipe', async () => {
        const pipe = new ValidationPipe();
        for (const type of [MemberType.ADMIN, 'admin', 'OWNER', '', {}, 1]) {
            await expect(pipe.transform(input(type), { type: 'body', metatype: MemberInput }))
                .rejects.toBeInstanceOf(BadRequestException);
        }
    });

    it('also rejects privileged roles before hashing, writes or token creation without the pipe', async () => {
        const { service, db, auth } = setup();
        for (const type of [MemberType.ADMIN, 'admin', 'OWNER', '', {}, 1]) {
            await expect(service.signup(input(type) as any)).rejects.toBeInstanceOf(BadRequestException);
        }
        expect(auth.hashPassword).not.toHaveBeenCalled();
        expect(db.create).not.toHaveBeenCalled();
        expect(auth.createToken).not.toHaveBeenCalled();
    });

    it.each([MemberType.USER, MemberType.EXPERT, undefined, null])('retains supported signup and defaults (%s)', async type => {
        const { service, db, auth } = setup();
        const payload = input(type);
        await expect(new ValidationPipe().transform(payload, { type: 'body', metatype: MemberInput })).resolves.toBeDefined();
        const result = await service.signup(payload as any);
        expect(db.create).toHaveBeenCalledWith(expect.objectContaining({
            memberType: type ?? MemberType.USER, memberPassword: 'hashed', memberCountry: 'UZ',
        }));
        expect(auth.createToken).toHaveBeenCalledWith(result);
        expect(payload.memberPassword).toBe('password');
    });

    it('ignores forged status, counters, country and Mongo operators even for direct service callers', async () => {
        const { service, db } = setup();
        await service.signup({ ...input(), memberStatus: 'ACTIVE', memberRank: 999,
            memberCountry: 'US', $set: { memberType: 'ADMIN' } } as any);
        const saved = db.create.mock.calls[0][0];
        expect(saved.memberType).toBe(MemberType.USER);
        expect(saved.memberCountry).toBe('UZ');
        for (const key of ['memberStatus', 'memberRank', '$set']) expect(saved).not.toHaveProperty(key);
    });
});
