import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['member', 'admin', 'owner'],
      default: 'member',
    },
    unreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastReadMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    lastReadAt: {
      type: Date,
      default: null,
    },
    mutedUntil: {
      type: Date,
      default: null,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['direct', 'group'],
      required: true,
      index: true,
    },
    directKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      default: null,
    },
    participants: {
      type: [participantSchema],
      required: true,
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length >= 1;
        },
        message: 'Conversation must have at least one participant',
      },
    },
    lastMessage: {
      messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
      senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      senderDeviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', default: null },
      messageType: { type: String, default: null },
      sentAt: { type: Date, default: null },
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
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

conversationSchema.index({ 'participants.userId': 1, lastMessageAt: -1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
