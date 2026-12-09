import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import multer from 'multer';
import { requireRole } from '@/lib/auth';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES },
}).single('file');

export async function handleAdminUpload(req: Request, res: Response): Promise<void> {
  const auth = await requireRole(['ADMIN']);
  if (!auth.ok) {
    auth.response.sendTo(res);
    return;
  }

  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No image file provided.' });
      return;
    }

    const ext = ALLOWED_TYPES[file.mimetype.toLowerCase()];
    if (!ext) {
      res.status(400).json({
        error: 'Unsupported image type. Please upload JPG, PNG, WebP, or AVIF.',
      });
      return;
    }

    const uploadDir = path.join(process.cwd(), 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });

    const baseName =
      file.originalname
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'product';

    const fileName = `${baseName}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(uploadDir, fileName), file.buffer);

    res.status(201).json({ url: `/images/uploads/${fileName}` });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Image upload failed.',
    });
  }
}
