import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

const MAX_GLB_BYTES = env.GLB_MAX_MB * 1024 * 1024;
const ALLOWED_GLB_MIMES = new Set(['model/gltf-binary', 'application/octet-stream', '']);

const MAX_MP3_BYTES = env.MP3_MAX_MB * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const ALLOWED_THUMBNAIL_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function sanitizeGlbFilename(originalName: string): string {
  const base = path.basename(originalName || 'model.glb', path.extname(originalName || ''));
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${clean || 'model'}.glb`;
}

export function sanitizeMp3Filename(originalName: string): string {
  const base = path.basename(originalName || 'track.mp3', path.extname(originalName || ''));
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${clean || 'track'}.mp3`;
}

export function sanitizePdfFilename(originalName: string): string {
  const base = path.basename(originalName || 'cv.pdf', path.extname(originalName || ''));
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${clean || 'cv'}.pdf`;
}

export function isValidPdfMagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

export function isValidGlbMagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 12) return false;
  return buffer.subarray(0, 4).toString('ascii') === 'glTF';
}

export function isValidMp3MagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 3) return false;
  // ID3v2 header: "ID3"
  if (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) {
    return true;
  }
  // MPEG Audio frame sync: 0xFF followed by 0xFB, 0xF3, or 0xF2
  if (buffer[0] === 0xff && (buffer[1] === 0xfb || buffer[1] === 0xf3 || buffer[1] === 0xf2)) {
    return true;
  }
  return false;
}

export function isValidThumbnailMagicBytes(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  return false;
}

export const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError('Unsupported image format. Allowed: JPEG, PNG, WebP, AVIF.', {
          statusCode: 400,
          code: 'INVALID_UPLOAD',
        })
      );
    }
    return cb(null, true);
  },
}).single('file');

const ALLOWED_WORK_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadWorkImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_WORK_IMAGE_MIMES.has(file.mimetype)) {
      return cb(
        new AppError('Unsupported image format. Allowed: JPG, PNG, WebP (max 5 MB).', {
          statusCode: 400,
          code: 'INVALID_UPLOAD',
        })
      );
    }
    return cb(null, true);
  },
}).single('file');

export const uploadSingleGlb = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_GLB_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.glb') {
      return cb(
        new AppError('Invalid file extension. Only .glb files are allowed.', {
          statusCode: 400,
          code: 'INVALID_GLB_FILE',
        })
      );
    }
    if (!ALLOWED_GLB_MIMES.has(file.mimetype)) {
      return cb(
        new AppError(
          `Unsupported MIME type "${file.mimetype}". Expected model/gltf-binary for .glb file.`,
          {
            statusCode: 400,
            code: 'INVALID_GLB_MIME',
          }
        )
      );
    }
    return cb(null, true);
  },
}).single('file');

export const uploadSingleMp3 = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MP3_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.mp3') {
      return cb(
        new AppError('Invalid file extension. Only .mp3 files are allowed.', {
          statusCode: 400,
          code: 'INVALID_MP3_FILE',
        })
      );
    }
    if (file.mimetype !== 'audio/mpeg') {
      return cb(
        new AppError(
          `Unsupported MIME type "${file.mimetype}". Expected audio/mpeg for .mp3 file.`,
          {
            statusCode: 400,
            code: 'INVALID_MP3_MIME',
          }
        )
      );
    }
    return cb(null, true);
  },
}).single('file');

export const uploadTrackThumbnail = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_THUMBNAIL_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_THUMBNAIL_MIMES.has(file.mimetype)) {
      return cb(
        new AppError('Unsupported thumbnail format. Allowed: JPG, PNG, WebP.', {
          statusCode: 400,
          code: 'INVALID_THUMBNAIL_MIME',
        })
      );
    }
    return cb(null, true);
  },
}).single('file');

export const uploadSinglePdf = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.pdf') {
      return cb(
        new AppError('Invalid file extension. Only .pdf files are allowed.', {
          statusCode: 400,
          code: 'INVALID_PDF_FILE',
        })
      );
    }
    if (file.mimetype !== 'application/pdf') {
      return cb(
        new AppError(
          `Unsupported MIME type "${file.mimetype}". Expected application/pdf for .pdf file.`,
          {
            statusCode: 400,
            code: 'INVALID_PDF_MIME',
          }
        )
      );
    }
    return cb(null, true);
  },
}).single('file');
