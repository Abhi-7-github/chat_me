import mongoose from 'mongoose';

const recipientPayloadSchema = new mongoose.Schema(
  {
    deviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      required: true,
    },
    ciphertext: {
      type: String,
      required: true,
    },
  },
  { _id: false },
);

const deliveryReceiptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    deviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const reactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    emoji: { type: String, required: true, trim: true, maxlength: 16 },
    reactedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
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
      enum: ['text', 'image', 'video', 'audio', 'voice', 'document', 'system'],
      default: 'text',
    },
    encryptedPayload: {
      ciphertext: { type: String, required: true },
      encryptionVersion: { type: String, default: 'e2ee-v1' },
      senderKeyId: { type: String, default: null },
      iv: { type: String, default: null },
      authTag: { type: String, default: null },
      recipientPayloads: { type: [recipientPayloadSchema], default: [] },
    },
    replyToMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    attachment: {
      attachmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Attachment', default: null },
      kind: { type: String, default: null },
      name: { type: String, default: null },
      size: { type: String, default: null },
      mimeType: { type: String, default: null },
    },
    forwardedFrom: {
      messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
      conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', default: null },
    },
    reactions: {
      type: [reactionSchema],
      default: [],
    },
    deliveredTo: {
      type: [deliveryReceiptSchema],
      default: [],
    },
    readBy: {
      type: [deliveryReceiptSchema],
      default: [],
    },
    editedAt: {
      type: Date,
      default: null,
    },
    starredBy: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    deletedFor: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    deletedForEveryoneAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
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

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index(
  { conversationId: 1, senderId: 1, clientMessageId: 1 },
  { unique: true },
);

export const Message = mongoose.model('Message', messageSchema);
