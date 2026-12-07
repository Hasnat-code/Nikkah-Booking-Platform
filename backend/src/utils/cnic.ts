import crypto from 'crypto';
import { env } from '../config/env';

const CNIC_REGEX = /^\d{5}-\d{7}-\d$/;

export function isValidCnic(cnic: string): boolean {
  return CNIC_REGEX.test(cnic.trim());
}

export function maskCnic(cnic: string): string {
  const clean = cnic.trim();
  if (!CNIC_REGEX.test(clean)) return 'XXXXX-XXXXXXX-X';
  return `${clean.slice(0, 5)}-*******-${clean.slice(-1)}`;
}

function deriveKey(): Buffer {
  return crypto.createHash('sha256').update(env.CNIC_ENCRYPTION_KEY).digest();
}

export function encryptCnic(cnic: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(), iv);
  const encrypted = Buffer.concat([cipher.update(cnic.trim(), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptCnic(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  if (!ivHex || !tagHex || !dataHex) return '';
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    deriveKey(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final()
  ]);
  return decrypted.toString('utf8');
}
