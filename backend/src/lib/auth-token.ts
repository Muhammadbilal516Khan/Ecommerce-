import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { MainRole, UserRole, WorkerPosition } from './types';

export const SESSION_COOKIE_NAME = 'omnimart_session';

export interface SignedTokenPayload {
  sid: string;
  uid: string;
  mr: MainRole;
  r: UserRole;
  pos?: WorkerPosition;
  exp: number;
}

let cachedSecret: string | null = null;

export function getAuthSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (cachedSecret) return cachedSecret;

  const dataDir = path.join(process.cwd(), 'data');
  const secretPath = path.join(dataDir, '.auth-secret');
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf-8').trim();
      if (existing.length >= 32) {
        cachedSecret = existing;
        return existing;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, 'utf-8');
    cachedSecret = generated;
    return generated;
  } catch {
    // Fallback deterministic only if filesystem is read-only
    cachedSecret = crypto.createHash('sha256').update(process.cwd() + ':omnimart-fallback').digest('hex');
    return cachedSecret;
  }
}

export function signSessionToken(payload: SignedTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SignedTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SignedTokenPayload;
    if (!decoded || !decoded.sid || !decoded.uid || !decoded.mr || !decoded.exp) return null;
    if (decoded.exp <= Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
