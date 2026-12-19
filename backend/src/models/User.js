const mongoose = require('mongoose');

const privacySettingsSchema = new mongoose.Schema(
  {
    showBio: { type: Boolean, default: true },
    showCountry: { type: Boolean, default: true },
    showCity: { type: Boolean, default: false },
    showTimeZone: { type: Boolean, default: true },
    showEmail: { type: Boolean, default: false }, // SRS 7.3: Never publish private email by default
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['member', 'admin'],
      default: 'member',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    country: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    timeZone: {
      type: String,
      trim: true,
      maxlength: 64,
      default: 'UTC',
    },
    avatarUrl: {
      type: String,
      trim: true,
      maxlength: 3 * 1024 * 1024,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'pending', 'deactivated'],
      default: 'active',
    },
    suspensionReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
    },
    privacySettings: {
      type: privacySettingsSchema,
      default: () => ({}),
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    deletionRequestedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ name: 'text', bio: 'text' });
userSchema.index({ role: 1, status: 1 });
userSchema.index({ country: 1, timeZone: 1 });

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    bio: this.bio,
    country: this.country,
    city: this.city,
    timeZone: this.timeZone,
    avatarUrl: this.avatarUrl,
    status: this.status,
    suspensionReason: this.suspensionReason || undefined,
    isEmailVerified: this.isEmailVerified,
    privacySettings: this.privacySettings,
    deletionRequestedAt: this.deletionRequestedAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

userSchema.methods.toPublicProfile = function toPublicProfile() {
  const privacy = this.privacySettings || {};
  const profile = {
    _id: this._id,
    name: this.name,
    avatarUrl: this.avatarUrl,
    role: this.role,
    status: this.status,
    createdAt: this.createdAt,
  };
  if (privacy.showBio !== false) profile.bio = this.bio;
  if (privacy.showCountry !== false) profile.country = this.country;
  if (privacy.showCity === true) profile.city = this.city;
  if (privacy.showTimeZone !== false) profile.timeZone = this.timeZone;
  if (privacy.showEmail === true) profile.email = this.email;
  return profile;
};

module.exports = mongoose.model('User', userSchema);
