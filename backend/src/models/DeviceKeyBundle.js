import mongoose from 'mongoose';

const oneTimePreKeySchema = new mongoose.Schema(
  {
    keyId: { type: Number, required: true },
    publicKey: { type: String, required: true, trim: true },
    consumedAt: { type: Date, default: null },
  },
  { _id: false },
);

const deviceKeyBundleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    deviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      required: true,
      unique: true,
    },
    registrationId: {
      type: Number,
      required: true,
      min: 1,
    },
    identityKeyPublic: {
      type: String,
      required: true,
      trim: true,
    },
    signedPreKey: {
      keyId: { type: Number, required: true },
      publicKey: { type: String, required: true, trim: true },
      signature: { type: String, required: true, trim: true },
    },
    oneTimePreKeys: {
      type: [oneTimePreKeySchema],
      default: [],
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

deviceKeyBundleSchema.index({ userId: 1, deviceId: 1 });

export const DeviceKeyBundle = mongoose.model('DeviceKeyBundle', deviceKeyBundleSchema);
