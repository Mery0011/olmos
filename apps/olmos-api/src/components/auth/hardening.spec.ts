jest.mock('uuid', () => ({ v4: jest.fn() }));

import { Types } from 'mongoose';
import { AuthService } from './auth.service';
import { ProductService } from '../product/product.service';
import { MemberService } from '../member/member.service';
import { BoardArticleService } from '../board-article/board-article.service';
import { CommentService } from '../comment/comment.service';
import { FollowService } from '../follow/follow.service';
import { ProductStatus } from '../../libs/enums/product.enum';
import { escapeRegExp } from '../../libs/config';
import { NotFoundException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { MemberStatus } from '../../libs/enums/member.enum';

const storage = () => ({ findOneAndUpdate: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({ memberId: 'owner' }) }), aggregate: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([]) }) });

describe('API hardening', () => {
    it('signs only the six allowed member fields', async () => {
        const jwt = { signAsync: jest.fn().mockResolvedValue('token') };
        const auth = new AuthService(jwt as any);
        const member = { _id: 'id', memberType: 'USER', memberStatus: 'ACTIVE', memberNick: 'nick', memberFullName: 'Name', memberImage: 'image', memberPassword: 'secret', memberPhone: 'phone', memberProducts: 99, createdAt: new Date() };
        await auth.createToken(member as any);
        expect(jwt.signAsync).toHaveBeenCalledWith({ _id: 'id', memberType: 'USER', memberStatus: 'ACTIVE', memberNick: 'nick', memberFullName: 'Name', memberImage: 'image' });
    });

    it.each([false, true])('protects product updates (admin=%s) and computes lifecycle dates', async admin => {
        const db = storage();
        const members = { memberStatsEditor: jest.fn() };
        const service = new ProductService(db as any, members as any, {} as any, {} as any);
        const input: any = { _id: 'id', productStatus: ProductStatus.SOLD, productTitle: 'Ring', memberId: 'attacker', productViews: 999, productLikes: 999, productComments: 999, productRank: 999, soldAt: new Date(0), deletedAt: new Date(0), $inc: { productRank: 10 } };
        if (admin) await service.updateProductByAdmin(input);
        else await service.updateProduct('owner' as any, input);
        const update = db.findOneAndUpdate.mock.calls[0][1];
        expect(update).toEqual({ $set: { productStatus: ProductStatus.SOLD, productTitle: 'Ring', soldAt: expect.any(Date) } });
        expect(update.$set.soldAt.getTime()).toBeGreaterThan(0);
    });

    it('protects member self-service while retaining explicit admin role/status changes', async () => {
        const db = storage();
        const service = new MemberService(db as any, {} as any, { createToken: jest.fn() } as any, {} as any, {} as any);
        const input: any = { _id: 'id', memberNick: 'name', memberType: 'ADMIN', memberStatus: 'BLOCK', memberRank: 999, memberProducts: 99, memberLikes: 99, $set: { memberType: 'ADMIN' } };
        await service.updateMember('owner' as any, input);
        expect(db.findOneAndUpdate.mock.calls[0][1]).toEqual({ $set: { memberNick: 'name' } });
        await service.updateMemberByAdmin(input);
        expect(db.findOneAndUpdate.mock.calls[1][1]).toEqual({ $set: { memberNick: 'name', memberType: 'ADMIN', memberStatus: 'BLOCK' } });
    });

    it('escapes regex metacharacters as literal search text', () => {
        const text = '.*+?^${}()|[]\\';
        const regex = new RegExp(escapeRegExp(text), 'i');
        expect(regex.test(text)).toBe(true);
        expect(regex.test('unrelated')).toBe(false);
    });

    it('returns empty pagination wrappers for every aggregate list flow', async () => {
        const db = storage();
        const product = new ProductService(db as any, {} as any, {} as any, {} as any);
        const member = new MemberService(db as any, {} as any, {} as any, {} as any, {} as any);
        const article = new BoardArticleService(db as any, {} as any, {} as any, {} as any);
        const comment = new CommentService(db as any, {} as any, {} as any, {} as any);
        const follow = new FollowService(db as any, {} as any);
        const input: any = { page: 1, limit: 10, search: { followerId: 'id', followingId: 'id' } };
        const calls = [product.getProducts(null as any, input), product.getExpertProducts('id' as any, input), product.getAllProductsByAdmin(input), member.getExperts(null as any, input), member.getAllMembersByAdmin(input), article.getBoardArticles(null as any, input), article.getAllBoardArticlesByAdmin(input), comment.getComments(null as any, input), follow.getMemberFollowers(null as any, input), follow.getMemberFollowings(null as any, input)];
        for (const result of await Promise.all(calls)) expect(result).toEqual({ list: [], metaCounter: [] });
    });

    it('uses authentication and not-found exceptions without changing messages', async () => {
        const query = { select: jest.fn().mockReturnThis(), exec: jest.fn().mockResolvedValue(null) };
        const db = { findOne: jest.fn().mockReturnValue(query) };
        const member = new MemberService(db as any, {} as any, { comparePasswords: jest.fn().mockResolvedValue(false) } as any, {} as any, {} as any);
        await expect(member.login({ memberNick: 'nick', memberPassword: 'password' } as any)).rejects.toBeInstanceOf(UnauthorizedException);
        query.exec.mockResolvedValue({ memberStatus: MemberStatus.BLOCK } as any);
        await expect(member.login({ memberNick: 'nick', memberPassword: 'password' } as any)).rejects.toBeInstanceOf(ForbiddenException);
        query.exec.mockResolvedValue({ memberStatus: MemberStatus.ACTIVE } as any);
        await expect(member.login({ memberNick: 'nick', memberPassword: 'password' } as any)).rejects.toBeInstanceOf(UnauthorizedException);
        const productDb = { findOne: jest.fn().mockReturnValue({ lean: jest.fn().mockReturnThis(), exec: jest.fn().mockResolvedValue(null) }) };
        await expect(new ProductService(productDb as any, {} as any, {} as any, {} as any).getProduct(null as any, new Types.ObjectId() as any)).rejects.toBeInstanceOf(NotFoundException);
    });
});
