jest.mock('uuid', () => ({ v4: jest.fn(() => jest.requireActual('crypto').randomUUID()) }));

import { mkdtemp, readdir, readFile, rm, mkdir, symlink, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import * as path from 'path';
import { Readable } from 'stream';
import { v4 } from 'uuid';
import { FileUpload } from 'graphql-upload';
import { BadRequestException } from '@nestjs/common';
import { uploadImages } from './image-upload';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGJkAAAAASUVORK5CYII=', 'base64');
const jpeg = Buffer.from([255, 216, 255, 224, 0, 2, 255, 217]);
const file = (filename = 'photo.png', mimetype = 'image/png', content = png) => ({
    filename, mimetype, encoding: '7bit', createReadStream: jest.fn(() => Readable.from([content])),
}) as unknown as FileUpload;

describe('Image upload storage boundary', () => {
    let temporary: string;
    let root: string;
    beforeEach(async () => {
        temporary = await mkdtemp(path.join(tmpdir(), 'olmos-upload-test-'));
        root = path.join(temporary, 'uploads');
    });
    afterEach(async () => {
        await rm(temporary, { recursive: true, force: true });
        jest.clearAllMocks();
    });

    it.each(['..', '../outside', '/tmp', 'member/../../', 'product\\..', '%2e%2e', 'notice', 'member\0', ''])
        ('rejects target %p before opening a stream or creating a directory', async target => {
            const upload = file();
            await expect(uploadImages([Promise.resolve(upload)], target, root)).rejects.toBeInstanceOf(BadRequestException);
            expect(upload.createReadStream).not.toHaveBeenCalled();
            expect(await readdir(temporary)).toEqual([]);
        });

    it.each(['member', 'product', 'article'])('writes valid PNG/JPEG uploads under %s in order', async target => {
        const urls = await uploadImages([
            Promise.resolve(file('../../name.PNG')),
            Promise.resolve(file('photo.jpg', 'image/jpeg', jpeg)),
        ], target, root);
        expect(urls[0]).toMatch(new RegExp(`^uploads/${target}/[^/]+\\.png$`));
        expect(urls[1]).toMatch(new RegExp(`^uploads/${target}/[^/]+\\.jpeg$`));
        expect(await readFile(path.join(root, target, path.basename(urls[0])))).toEqual(png);
        expect(await readFile(path.join(root, target, path.basename(urls[1])))).toEqual(jpeg);
    });

    it('rejects unsupported or mismatched metadata before writing any batch files', async () => {
        for (const upload of [file('image.svg', 'image/svg+xml'), file('image.png', 'text/html'), file('image.jpg', 'image/png')]) {
            await expect(uploadImages([Promise.resolve(file()), Promise.resolve(upload)], 'member', root)).rejects.toBeInstanceOf(BadRequestException);
        }
        expect(await readdir(temporary)).toEqual([]);
    });

    it('rejects forged content, truncated headers and oversized streams and rolls back the whole batch', async () => {
        for (const content of [Buffer.from('<svg><script/></svg>'), Buffer.from([137, 80]), Buffer.concat([png, Buffer.alloc(10 * 1024 * 1024)])]) {
            await expect(uploadImages([Promise.resolve(file()), Promise.resolve(file('fake.png', 'image/png', content))], 'product', root))
                .rejects.toBeInstanceOf(BadRequestException);
            expect(await readdir(path.join(root, 'product'))).toEqual([]);
        }
    });

    it('checks a signature split across stream chunks without changing the file', async () => {
        const upload = file();
        upload.createReadStream = () => Readable.from([png.subarray(0, 1), png.subarray(1, 5), png.subarray(5)]) as any;
        const [url] = await uploadImages([Promise.resolve(upload)], 'article', root);
        expect(await readFile(path.join(root, 'article', path.basename(url)))).toEqual(png);
    });

    it('propagates stream failures and removes partial files', async () => {
        const upload = file();
        upload.createReadStream = () => Readable.from((async function* () { yield png; throw new Error('stream failed'); })()) as any;
        await expect(uploadImages([Promise.resolve(upload)], 'member', root)).rejects.toThrow('stream failed');
        expect(await readdir(path.join(root, 'member'))).toEqual([]);
    });

    it('rejects a target-directory symlink pointing outside uploads', async () => {
        const outside = path.join(temporary, 'outside');
        await mkdir(root); await mkdir(outside);
        await symlink(outside, path.join(root, 'member'));
        await expect(uploadImages([Promise.resolve(file())], 'member', root)).rejects.toThrow('Invalid upload directory');
        expect(await readdir(outside)).toEqual([]);
    });

    it('does not overwrite or remove an existing file on a name collision', async () => {
        await mkdir(path.join(root, 'member'), { recursive: true });
        const existing = path.join(root, 'member', 'collision.png');
        await writeFile(existing, 'keep');
        (v4 as jest.Mock).mockReturnValueOnce('collision');
        await expect(uploadImages([Promise.resolve(file())], 'member', root)).rejects.toMatchObject({ code: 'EEXIST' });
        expect(await readFile(existing, 'utf8')).toBe('keep');
    });

    it('rejects an empty/oversized batch and failed upload promises without writing', async () => {
        for (const files of [[], Array.from({ length: 11 }, () => Promise.resolve(file()))]) {
            await expect(uploadImages(files, 'member', root)).rejects.toBeInstanceOf(BadRequestException);
        }
        await expect(uploadImages([Promise.reject(new Error('multipart failed'))], 'member', root)).rejects.toThrow('multipart failed');
        expect(await readdir(temporary)).toEqual([]);
    });
});
