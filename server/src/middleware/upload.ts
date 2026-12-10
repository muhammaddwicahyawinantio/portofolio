import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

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
