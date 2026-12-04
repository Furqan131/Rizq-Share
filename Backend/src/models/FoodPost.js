const mongoose = require('mongoose');

const foodPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: null },
    quantity: { type: String, required: true },
    city: { type: String, required: true, index: true },
    area: { type: String, required: true },
    address: { type: String, required: true },
    imageUrl: { type: String, default: null },
    imagePublicId: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ['AVAILABLE', 'CLAIMED', 'COLLECTED', 'EXPIRED'],
      default: 'AVAILABLE',
    },
    approval: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    rejectionReason: { type: String, default: null },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    claimedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  }
);

module.exports = mongoose.models.FoodPost || mongoose.model('FoodPost', foodPostSchema);