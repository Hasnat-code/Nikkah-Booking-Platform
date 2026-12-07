import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env';
import { getIntegrationsConfig } from '../../config/integrations';
import { AppError } from '../../utils/AppError';

const LOCAL_PRIVATE_ROOT = path.resolve(process.cwd(), 'storage', 'private');

export interface StoredFileMeta {
  fileKey: string;
  driver: 'local' | 's3';
  sizeBytes: number;
  mimeType: string;
}

function getS3Client(): S3Client {
  const cfg = getIntegrationsConfig().storage;
  return new S3Client({
    region: cfg.s3Region || 'auto',
    endpoint: cfg.s3Endpoint || undefined,
    credentials: {
      accessKeyId: cfg.s3AccessKeyId,
      secretAccessKey: cfg.s3SecretAccessKey
    }
  });
}

function sanitizeKeySegment(seg: string): string {
  return seg.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function savePrivateFile(
  folder: string,
  originalName: string,
  buffer: Buffer,
  mimeType: string
): Promise<StoredFileMeta> {
  const safeFolder = sanitizeKeySegment(folder);
  const safeName = sanitizeKeySegment(originalName || 'file.bin');
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeName}`;
  const fileKey = `${safeFolder}/${uniqueName}`;
  const cfg = getIntegrationsConfig().storage;

  if (cfg.driver === 's3' && cfg.s3Bucket && cfg.s3AccessKeyId) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: cfg.s3Bucket,
        Key: fileKey,
        Body: buffer,
        ContentType: mimeType
      })
    );
    return { fileKey, driver: 's3', sizeBytes: buffer.length, mimeType };
  }

  const targetPath = path.resolve(LOCAL_PRIVATE_ROOT, fileKey);
  if (!targetPath.startsWith(LOCAL_PRIVATE_ROOT)) {
    throw new AppError(400, 'Invalid storage path.', 'INVALID_STORAGE_PATH');
  }
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, buffer);

  return { fileKey, driver: 'local', sizeBytes: buffer.length, mimeType };
}

export async function readPrivateFile(fileKey: string): Promise<Buffer> {
  const cfg = getIntegrationsConfig().storage;

  if (cfg.driver === 's3' && cfg.s3Bucket && cfg.s3AccessKeyId) {
    const client = getS3Client();
    const out = await client.send(
      new GetObjectCommand({
        Bucket: cfg.s3Bucket,
        Key: fileKey
      })
    );
    const bytes = await out.Body?.transformToByteArray();
    if (!bytes) {
      throw new AppError(404, 'File not found in S3 storage.', 'FILE_NOT_FOUND');
    }
    return Buffer.from(bytes);
  }

  const targetPath = path.resolve(LOCAL_PRIVATE_ROOT, fileKey);
  if (!targetPath.startsWith(LOCAL_PRIVATE_ROOT)) {
    throw new AppError(403, 'Forbidden file key.', 'FORBIDDEN');
  }
  try {
    return await fs.readFile(targetPath);
  } catch {
    throw new AppError(404, 'Private file not found.', 'FILE_NOT_FOUND');
  }
}

export function createSignedFileToken(fileKey: string, ttlSeconds = 300): string {
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = Buffer.from(JSON.stringify({ fileKey, exp: expiresAt })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', env.FILE_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySignedFileToken(token: string): { fileKey: string } {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) {
    throw new AppError(401, 'Malformed file access token.', 'INVALID_FILE_TOKEN');
  }
  const expectedSig = crypto
    .createHmac('sha256', env.FILE_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError(403, 'Invalid file access signature.', 'INVALID_FILE_TOKEN');
  }

  const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
    fileKey: string;
    exp: number;
  };
  if (!parsed.fileKey || parsed.exp < Math.floor(Date.now() / 1000)) {
    throw new AppError(403, 'Signed file link has expired.', 'FILE_TOKEN_EXPIRED');
  }
  return { fileKey: parsed.fileKey };
}

export async function generatePrivateSignedUrl(
  fileKey: string,
  baseApiPath = '/api/v1/documents/file',
  ttlSeconds = 300
): Promise<{ url: string; expiresAt: string }> {
  const cfg = getIntegrationsConfig().storage;
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();

  if (cfg.driver === 's3' && cfg.s3Bucket && cfg.s3AccessKeyId) {
    const client = getS3Client();
    const url = await getSignedUrl(
      client,
      new GetObjectCommand({ Bucket: cfg.s3Bucket, Key: fileKey }),
      { expiresIn: ttlSeconds }
    );
    return { url, expiresAt };
  }

  const token = createSignedFileToken(fileKey, ttlSeconds);
  return {
    url: `${baseApiPath}?token=${encodeURIComponent(token)}`,
    expiresAt
  };
}
