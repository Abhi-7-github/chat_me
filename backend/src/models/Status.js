import mongoose from 'mongoose';

const viewerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    viewedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const statusReactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    emoji: { type: String, required: true, trim: true, maxlength: 16 },
    reactedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const statusSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mediaType: {
      type: String,
      enum: ['text', 'image', 'video'],
      required: true,
    },
    textContent: {
      type: String,
      trim: true,
      maxlength: 700,
      default: null,
    },
    backgroundColor: {
      type: String,
      trim: true,
      maxlength: 32,
      default: '#1E293B',
    },
    attachmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Attachment',
      default: null,
    },
    privacy: {
      type: String,
      enum: ['contacts', 'except', 'only'],
      default: 'contacts',
    },
    allowedUserIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    excludedUserIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    viewers: {
      type: [viewerSchema],
      default: [],
    },
    reactions: {
      type: [statusReactionSchema],
      default: [],
    },
    expiresAt: {
      type: Date,
      required: true,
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

statusSchema.index({ userId: 1, expiresAt: -1 });

export const Status = mongoose.model('Status', statusSchema);
