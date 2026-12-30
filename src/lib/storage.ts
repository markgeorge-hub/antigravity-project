import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_SIGNATURES: Array<{
  mime: string;
  ext: string;
  check: (buf: Buffer) => boolean;
}> = [
  {
    mime: 'image/jpeg',
    ext: 'jpg',
    check: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    mime: 'image/png',
    ext: 'png',
    check: (buf) =>
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47,
  },
  {
    mime: 'image/webp',
    ext: 'webp',
    check: (buf) =>
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

export async function saveValidatedImageUpload(
  file: File
): Promise<{ url: string; mime: string; size: number }> {
  if (file.size === 0) {
    throw new Error('Uploaded file is empty');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds maximum allowed size of 5MB');
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const matched = ALLOWED_SIGNATURES.find((sig) => sig.check(buffer));
  if (!matched) {
    throw new Error('Unsupported or invalid image format. Only JPEG, PNG, and WebP are allowed.');
  }

  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });

  const safeFilename = `${crypto.randomUUID()}.${matched.ext}`;
  const targetPath = path.join(uploadsDir, safeFilename);
  await fs.writeFile(targetPath, buffer);

  return {
    url: `/uploads/${safeFilename}`,
    mime: matched.mime,
    size: file.size,
  };
}
