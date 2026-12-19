const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const { AppError } = require('../utils/apiResponse');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.sb_token) {
    return req.cookies.sb_token;
  }
  return null;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError(401, 'Authentication required. Please log in.', 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch (err) {
      throw new AppError(401, 'Your session has expired or is invalid. Please log in again.', 'INVALID_TOKEN');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new AppError(401, 'Account not found or no longer active.', 'UNAUTHORIZED');
    }
    if (user.status === 'suspended') {
      throw new AppError(403, 'Your account has been suspended. Please contact an administrator.', 'ACCOUNT_SUSPENDED');
    }
    if (user.status === 'deactivated') {
      throw new AppError(401, 'This account has been deactivated.', 'ACCOUNT_DEACTIVATED');
    }
    if (typeof decoded.tv === 'number' && decoded.tv !== user.tokenVersion) {
      throw new AppError(401, 'Session has been invalidated. Please log in again.', 'SESSION_REVOKED');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalAuthenticate(req, res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (user && user.status === 'active' && decoded.tv === user.tokenVersion) {
      req.user = user;
    }
  } catch (_err) {
    // Ignore invalid optional token for public routes
  }
  next();
}

module.exports = { authenticate, optionalAuthenticate, extractToken };
