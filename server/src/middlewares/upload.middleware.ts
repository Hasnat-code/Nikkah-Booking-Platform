import multer from 'multer';
import { AppError } from '../utils/AppError';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf'
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const privateUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      cb(
        new AppError(
          400,
          'Unsupported file type. Upload JPEG, PNG, WEBP, or PDF files only.',
          'INVALID_MIME_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  }
});
