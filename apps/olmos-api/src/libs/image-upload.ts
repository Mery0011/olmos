import { BadRequestException } from '@nestjs/common';
import type { FileUpload } from 'graphql-upload';
import { mkdir, open, realpath, unlink } from 'fs/promises';
import * as path from 'path';
import { Transform } from 'stream';
import { pipeline } from 'stream/promises';
import { getSerialForImage } from './config';

const targets = ['member', 'product', 'article'];
const maxBytes = 10 * 1024 * 1024;
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const invalidImage = () => new BadRequestException('Only matching JPEG or PNG images are allowed.');

function validateMetadata(file: FileUpload): 'png' | 'jpeg' {
    if (!file || typeof file.filename !== 'string') throw invalidImage();
    const extension = path.extname(file.filename).toLowerCase();
    if (extension === '.png' && file.mimetype === 'image/png') return 'png';
    if (['.jpg', '.jpeg'].includes(extension) && ['image/jpeg', 'image/jpg'].includes(file.mimetype)) return 'jpeg';
    throw invalidImage();
}

function imageValidator(kind: 'png' | 'jpeg'): Transform {
    let bytes = 0;
    let header = Buffer.alloc(0);
    let checked = false;
    const headerSize = kind === 'png' ? 8 : 3;
    return new Transform({
        transform(chunk: Buffer, _encoding, callback) {
            bytes += chunk.length;
            if (bytes > maxBytes) return callback(new BadRequestException('Each image must be at most 10 MiB.'));
            if (!checked) {
                header = Buffer.concat([header, chunk]);
                if (header.length < headerSize) return callback();
                const valid = kind === 'png'
                    ? header.subarray(0, 8).equals(pngSignature)
                    : header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
                if (!valid) return callback(invalidImage());
                checked = true;
                callback(null, header);
                header = Buffer.alloc(0);
                return;
            }
            callback(null, chunk);
        },
        flush(callback) {
            callback(checked ? undefined : invalidImage());
        },
    });
}

/** Both GraphQL upload mutations share validation, limits and failure cleanup. */
export async function uploadImages(
    files: Promise<FileUpload>[],
    target: string,
    root = path.resolve('uploads'),
): Promise<string[]> {
    if (typeof target !== 'string' || !targets.includes(target)) {
        throw new BadRequestException('Invalid upload target.');
    }
    if (!Array.isArray(files) || files.length < 1 || files.length > 10) {
        throw new BadRequestException('Upload between 1 and 10 images.');
    }
    const uploads = await Promise.all(files);
    const kinds = uploads.map(validateMetadata);
    await mkdir(root, { recursive: true });
    const realRoot = await realpath(root);
    const directory = path.join(realRoot, target);
    await mkdir(directory, { recursive: true });
    // Permit a shared uploads root for deployments, but no target-directory symlinks.
    if (await realpath(directory) !== directory) throw new BadRequestException('Invalid upload directory.');

    const created: string[] = [];
    const urls: string[] = [];
    try {
        for (let index = 0; index < uploads.length; index++) {
            const extension = kinds[index] === 'png' ? '.png' : '.jpeg';
            const name = getSerialForImage(`image${extension}`);
            const destination = path.join(directory, name);
            // Exclusive creation prevents overwriting existing files or following file symlinks.
            const handle = await open(destination, 'wx', 0o644);
            created.push(destination);
            try {
                await pipeline(uploads[index].createReadStream(), imageValidator(kinds[index]), handle.createWriteStream());
            } finally {
                await handle.close();
            }
            urls.push(`uploads/${target}/${name}`);
        }
        return urls;
    } catch (error) {
        await Promise.all(created.map(file => unlink(file).catch(() => undefined)));
        throw error;
    }
}
