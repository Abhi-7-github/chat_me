import mongoose from 'mongoose';

const blockedUserSchema = new mongoose.Schema(
  {
    blockerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    blockedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

blockedUserSchema.index({ blockerId: 1, blockedId: 1 }, { unique: true });

export const BlockedUser = mongoose.model('BlockedUser', blockedUserSchema);
