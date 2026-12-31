import mongoose from 'mongoose';

const scheduledMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    senderDeviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      required: true,
    },
    clientMessageId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 128,
    },
    messageType: {
      type: String,
      enum: ['text', 'image', 'video', 'audio', 'voice', 'document'],
      default: 'text',
    },
    encryptedPayload: {
      ciphertext: { type: String, required: true },
      encryptionVersion: { type: String, default: 'e2ee-v1' },
      senderKeyId: { type: String, default: null },
      iv: { type: String, default: null },
      authTag: { type: String, default: null },
      recipientPayloads: {
        type: [
          {
            deviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
            ciphertext: { type: String, required: true },
          },
        ],
        default: [],
      },
    },
    sendAt: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'cancelled', 'failed'],
      default: 'pending',
      index: true,
    },
    dispatchedMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    errorReason: {
      type: String,
      default: null,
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

scheduledMessageSchema.index({ status: 1, sendAt: 1 });

export const ScheduledMessage = mongoose.model('ScheduledMessage', scheduledMessageSchema);
