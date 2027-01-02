const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, index: true },
    subject: { type: String, required: true },
    type: {
      type: String,
      enum: ['verification', 'password_reset', 'low_stock_alert', 'order_confirmation'],
      required: true,
      index: true,
    },
    deliveryMode: {
      type: String,
      enum: ['smtp', 'dev_outbox'],
      default: 'dev_outbox',
    },
    status: {
      type: String,
      enum: ['sent', 'logged', 'failed'],
      default: 'logged',
    },
    previewUrl: { type: String, default: '' },
    actionUrl: { type: String, default: '' },
    html: { type: String, default: '' },
    text: { type: String, default: '' },
    error: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmailLog', emailLogSchema);
