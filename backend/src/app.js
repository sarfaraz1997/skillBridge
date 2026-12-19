const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const config = require('./config/env');
const apiRoutes = require('./routes');
const { sanitizeObject } = require('./utils/sanitize');
const { apiRateLimiter } = require('./middleware/rateLimit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Trust Vercel / reverse proxy headers for express-rate-limit and secure cookies
if (config.isProduction || config.isVercel) {
  app.set('trust proxy', 1);
}

// Security HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow uploaded avatar images to render on frontend origin
  })
);

// CORS configuration
const allowedOrigins = config.clientUrl
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || !config.isProduction) {
        return callback(null, true);
      }
      // Allow Vercel deployment and preview domains when running on Vercel
      if (config.isVercel && origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Basic request logging (disabled during tests)
if (!config.isTest) {
  app.use(morgan(config.isProduction ? 'combined' : 'dev'));
}

// Sanitize incoming body & query against MongoDB operator injection
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') req.body = sanitizeObject(req.body);
  if (req.query && typeof req.query === 'object') req.query = sanitizeObject(req.query);
  next();
});

// Safe static serving for validated avatar uploads (local/self-hosted mode)
if (!config.isVercel) {
  app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d' }));
}

// Versioned REST API (SRS 5.4) + /api alias (SRS 8.2)
app.use('/api/v1', apiRateLimiter, apiRoutes);
app.use('/api', apiRateLimiter, apiRoutes);

// Serve built frontend in self-hosted production mode (Vercel CDN handles static files directly)
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (config.isProduction && !config.isVercel) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
