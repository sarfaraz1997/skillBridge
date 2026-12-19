const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config/env');
const { AppError } = require('../utils/apiResponse');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = config.isVercel
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, config.uploadDir),
      filename: (_req, file, cb) => {
        const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
        const randomName = crypto.randomBytes(16).toString('hex');
        cb(null, `avatar-${randomName}${ext}`);
      },
    });

if (!config.isVercel) {
  fs.mkdirSync(config.uploadDir, { recursive: true });
}

const fileFilter = (_req, file, cb) => {
  if (!config.allowedAvatarMimeTypes.includes(file.mimetype)) {
    return cb(new AppError(400, 'Only JPEG, PNG, and WebP images are allowed.', 'INVALID_FILE_TYPE'));
  }
  cb(null, true);
};

const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxAvatarSizeBytes,
    files: 1,
  },
});

module.exports = { uploadAvatar };
