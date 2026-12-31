import mongoose from 'mongoose';

const deviceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    deviceIdentifier: {
      type: String,
      required: true,
      trim: true,
      maxlength: 128,
    },
    deviceName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    platform: {
      type: String,
      enum: ['web', 'android', 'ios', 'desktop', 'other'],
      required: true,
    },
    appVersion: {
      type: String,
      trim: true,
      maxlength: 32,
      default: null,
    },
    pushToken: {
      type: String,
      trim: true,
      default: null,
    },
    pushProvider: {
      type: String,
      enum: ['fcm', 'apns', 'webpush', 'none'],
      default: 'none',
    },
    identityKeyPublic: {
      type: String,
      trim: true,
      default: null,
    },
    signedPreKeyPublic: {
      type: String,
      trim: true,
      default: null,
    },
    registrationId: {
      type: Number,
      default: null,
    },
    ipAddress: {
      type: String,
      default: null,
    },
    userAgent: {
      type: String,
      default: null,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    revokedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

deviceSchema.index({ userId: 1, deviceIdentifier: 1 }, { unique: true });

export const Device = mongoose.model('Device', deviceSchema);
