jest.mock('uuid', () => ({ v4: jest.fn() }));
jest.mock('../../libs/image-upload', () => ({ uploadImages: jest.fn() }));

import { GUARDS_METADATA } from '@nestjs/common/constants';
import { MemberResolver } from './member.resolver';
import { AuthGuard } from '../auth/guards/auth.guard';
import { uploadImages } from '../../libs/image-upload';

describe('GraphQL image upload boundary', () => {
    const resolver = new MemberResolver({} as any);
    beforeEach(() => jest.resetAllMocks());

    it('keeps both mutations behind authentication', () => {
        for (const method of [resolver.imageUploader, resolver.imagesUploader]) {
            expect(Reflect.getMetadata(GUARDS_METADATA, method)).toContain(AuthGuard);
        }
    });

    it('returns the shared storage URL for profile/community single uploads', async () => {
        jest.mocked(uploadImages).mockResolvedValue(['uploads/member/new.png']);
        const file: any = { filename: 'photo.png' };
        await expect(resolver.imageUploader(file, 'member')).resolves.toBe('uploads/member/new.png');
        const [files, target] = jest.mocked(uploadImages).mock.calls[0];
        expect(target).toBe('member');
        await expect(files[0]).resolves.toBe(file);
    });

    it('returns ordered product URLs and exposes a batch failure instead of swallowing it', async () => {
        const files = [Promise.resolve({} as any), Promise.resolve({} as any)];
        jest.mocked(uploadImages).mockResolvedValue(['uploads/product/a.png', 'uploads/product/b.jpeg']);
        await expect(resolver.imagesUploader(files, 'product')).resolves.toEqual(['uploads/product/a.png', 'uploads/product/b.jpeg']);
        const error = new Error('invalid content');
        jest.mocked(uploadImages).mockRejectedValue(error);
        await expect(resolver.imagesUploader(files, 'product')).rejects.toBe(error);
        await expect(resolver.imageUploader({} as any, '..')).rejects.toBe(error);
    });
});
