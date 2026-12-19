const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);

// Generate an ephemeral secret only for local dev/test if none provided; require it in production.
const jwtSecret = process.env.JWT_SECRET || (
  isProduction
    ? (() => { throw new Error('JWT_SECRET must be set in production'); })()
    : crypto.createHash('sha256').update('skillbridge-dev-secret-' + process.cwd()).digest('hex')
);

const config = {
  nodeEnv,
  isProduction,
  isVercel,
  isTest: nodeEnv === 'test',
  port: parseInt(process.env.PORT, 10) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb+srv://sa236210_db_user:exyr0pNE9Aw0JTDP@cluster0.itym8ex.mongodb.net/',
  usePersistentMemoryDb: process.env.USE_PERSISTENT_MEMORY_DB !== 'false',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  passwordMinLength: parseInt(process.env.PASSWORD_MIN_LENGTH, 10) || 8,
  emailProvider: process.env.EMAIL_PROVIDER || 'console',
  emailFrom: process.env.EMAIL_FROM || 'no-reply@skillbridge.local',
  autoSeed: process.env.AUTO_SEED === 'true' || (process.env.AUTO_SEED !== 'false' && !isProduction),
  uploadDir: isVercel ? '/tmp/skillbridge-uploads' : path.resolve(__dirname, '../../uploads'),
  maxAvatarSizeBytes: 2 * 1024 * 1024, // 2 MB
  allowedAvatarMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
};

module.exports = config;
