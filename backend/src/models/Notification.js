const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'exchange_request',
        'exchange_accepted',
        'exchange_declined',
        'exchange_cancelled',
        'exchange_completed',
        'exchange_disputed',
        'new_message',
        'project_invitation',
        'project_update',
        'review_received',
        'moderation_update',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    body: {
      type: String,
      trim: true,
      maxlength: 260,
      default: '',
    },
    referenceType: {
      type: String,
      enum: ['exchange', 'conversation', 'project', 'review', 'report', 'user', null],
      default: null,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
