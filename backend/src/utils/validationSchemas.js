const { z } = require('zod');
const config = require('../config/env');

const objectIdRegex = /^[a-f\d]{24}$/i;
const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid identifier format');

const passwordSchema = z
  .string()
  .min(config.passwordMinLength, `Password must be at least ${config.passwordMinLength} characters`)
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[0-9]/, 'Password must include at least one number');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80, 'Full name must be at most 80 characters'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(160),
  password: passwordSchema,
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required'),
  password: passwordSchema,
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(600).optional(),
  country: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  timeZone: z.string().trim().max(64).optional(),
  privacySettings: z
    .object({
      showBio: z.boolean().optional(),
      showCountry: z.boolean().optional(),
      showCity: z.boolean().optional(),
      showTimeZone: z.boolean().optional(),
      showEmail: z.boolean().optional(),
    })
    .optional(),
});

const skillSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(80, 'Title must be at most 80 characters'),
  categoryId: objectIdSchema,
  kind: z.enum(['teach', 'learn']),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  description: z.string().trim().max(1000, 'Description must be at most 1000 characters').optional().default(''),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

const updateSkillSchema = skillSchema.partial();

const createExchangeSchema = z.object({
  skillId: objectIdSchema,
  offeredSkillId: objectIdSchema.nullable().optional(),
  message: z.string().trim().max(800, 'Message must be at most 800 characters').optional().default(''),
});

const exchangeActionNoteSchema = z.object({
  note: z.string().trim().max(400).optional().default(''),
});

const sendMessageSchema = z.object({
  body: z.string().trim().min(1, 'Message cannot be empty').max(2000, 'Message must be at most 2000 characters'),
});

const createProjectSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
  categoryId: objectIdSchema.nullable().optional(),
  status: z.enum(['planning', 'active', 'paused', 'completed', 'archived']).optional().default('planning'),
  milestones: z
    .array(z.object({ title: z.string().trim().min(2).max(120) }))
    .max(20)
    .optional()
    .default([]),
});

const updateProjectSchema = z.object({
  title: z.string().trim().min(3).max(100).optional(),
  description: z.string().trim().min(10).max(1500).optional(),
  categoryId: objectIdSchema.nullable().optional(),
  status: z.enum(['planning', 'active', 'paused', 'completed', 'archived']).optional(),
  progress: z.number().min(0).max(100).optional(),
  milestones: z
    .array(
      z.object({
        _id: z.string().optional(),
        title: z.string().trim().min(2).max(120),
        isCompleted: z.boolean().optional().default(false),
      })
    )
    .max(20)
    .optional(),
});

const inviteProjectMemberSchema = z.object({
  userId: objectIdSchema,
});

const respondInvitationSchema = z.object({
  decision: z.enum(['accept', 'decline']),
});

const createReviewSchema = z.object({
  exchangeId: objectIdSchema,
  rating: z.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  comment: z.string().trim().max(1000, 'Comment must be at most 1000 characters').optional().default(''),
});

const createReportSchema = z.object({
  targetType: z.enum(['user', 'skill', 'message', 'project', 'review']),
  targetId: objectIdSchema,
  reason: z.enum([
    'harassment',
    'spam',
    'inappropriate_content',
    'misleading_info',
    'scam_or_fraud',
    'other',
  ]),
  details: z.string().trim().max(1000).optional().default(''),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).optional().default(''),
  icon: z.string().trim().max(40).optional().default('book'),
  isActive: z.boolean().optional().default(true),
});

const suspendUserSchema = z.object({
  status: z.enum(['active', 'suspended']),
  reason: z.string().trim().min(3, 'A reason is required for moderation actions').max(300),
});

const resolveReportSchema = z.object({
  status: z.enum(['open', 'in_review', 'resolved', 'dismissed']),
  resolutionNote: z.string().trim().max(600).optional().default(''),
  moderationAction: z
    .enum(['none', 'hide_target', 'restore_target', 'suspend_owner'])
    .optional()
    .default('none'),
});

module.exports = {
  objectIdSchema,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  skillSchema,
  updateSkillSchema,
  createExchangeSchema,
  exchangeActionNoteSchema,
  sendMessageSchema,
  createProjectSchema,
  updateProjectSchema,
  inviteProjectMemberSchema,
  respondInvitationSchema,
  createReviewSchema,
  createReportSchema,
  categorySchema,
  suspendUserSchema,
  resolveReportSchema,
};
