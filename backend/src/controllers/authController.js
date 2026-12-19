const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const { AppError, sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { sendEmail } = require('../services/emailService');

function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, tv: user.tokenVersion },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie('sb_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    maxAge: 24 * 60 * 60 * 1000,
  });
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError(409, 'An account with this email address already exists. Please log in instead.', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const verifyRaw = crypto.randomBytes(24).toString('hex');

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'member',
    status: 'active',
    isEmailVerified: false,
    emailVerificationTokenHash: hashToken(verifyRaw),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  await sendEmail({
    to: user.email,
    subject: 'Verify your SkillBridge account',
    text: `Welcome to SkillBridge! Verify your email using token: ${verifyRaw}`,
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  return sendSuccess(res, 201, 'Account created successfully.', {
    token,
    user: user.toSafeObject(),
    ...(config.isProduction ? {} : { verificationTokenPreview: verifyRaw }),
  });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token || typeof token !== 'string') {
    throw new AppError(400, 'Verification token is required.', 'VALIDATION_ERROR');
  }

  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw new AppError(400, 'Verification link is invalid or has expired.', 'INVALID_VERIFICATION_TOKEN');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();

  return sendSuccess(res, 200, 'Email address verified successfully.', {
    user: user.toSafeObject(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  // FR-02.2: Never reveal which field was incorrect
  const genericMessage = 'Invalid email or password.';

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user || user.status === 'deactivated') {
    throw new AppError(401, genericMessage, 'INVALID_CREDENTIALS');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError(401, genericMessage, 'INVALID_CREDENTIALS');
  }

  if (user.status === 'suspended') {
    throw new AppError(
      403,
      'Your account has been suspended. Please contact platform administration.',
      'ACCOUNT_SUSPENDED'
    );
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  return sendSuccess(res, 200, 'Signed in successfully.', {
    token,
    user: user.toSafeObject(),
  });
});

const logout = asyncHandler(async (req, res) => {
  // FR-02.4: Invalidate active server-side JWT via tokenVersion increment
  if (req.user) {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  }
  res.clearCookie('sb_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
  });
  return sendSuccess(res, 200, 'Signed out successfully.');
});

const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Authenticated user loaded.', {
    user: req.user.toSafeObject(),
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim(), status: { $ne: 'deactivated' } });

  let previewToken;
  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    });
    const resetLink = `${config.clientUrl}/reset-password?token=${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: 'SkillBridge Password Reset Request',
      text: `Reset your password using this link (expires in 1 hour): ${resetLink}`,
    });
    if (!config.isProduction) {
      previewToken = rawToken;
    }
  }

  // Always return generic confirmation so account existence isn't leaked
  return sendSuccess(
    res,
    200,
    'If an account exists for that email address, a password reset link has been sent.',
    previewToken ? { resetTokenPreview: previewToken } : null
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const record = await PasswordResetToken.findOne({
    tokenHash: hashToken(token),
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new AppError(400, 'Reset link is invalid or has expired. Please request a new one.', 'INVALID_RESET_TOKEN');
  }

  const user = await User.findById(record.userId);
  if (!user || user.status === 'deactivated') {
    throw new AppError(400, 'Account is no longer available.', 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.tokenVersion += 1; // Revoke all old sessions
  await user.save();

  record.usedAt = new Date();
  await record.save();

  return sendSuccess(res, 200, 'Password updated successfully. You may now sign in.');
});

module.exports = {
  register,
  verifyEmail,
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
};
