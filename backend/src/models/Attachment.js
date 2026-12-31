import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    uploaderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    uploaderDeviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      required: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'audio', 'voice', 'document'],
      required: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 128,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    storageProvider: {
      type: String,
      enum: ['local', 'cloudinary', 's3'],
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
    },
    url: {
      type: String,
      default: null,
    },
    metadata: {
      width: { type: Number, default: null },
      height: { type: Number, default: null },
      durationSeconds: { type: Number, default: null },
      checksumSha256: { type: String, default: null },
    },
    encryption: {
      isEncrypted: { type: Boolean, default: false },
      algorithm: { type: String, default: null },
      iv: { type: String, default: null },
      keyDigest: { type: String, default: null },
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

attachmentSchema.index({ conversationId: 1, createdAt: -1 });

export const Attachment = mongoose.model('Attachment', attachmentSchema);
