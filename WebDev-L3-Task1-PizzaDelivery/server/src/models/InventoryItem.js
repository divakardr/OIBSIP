const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['base', 'sauce', 'cheese', 'veggie'],
      required: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 50,
    },
    unit: {
      type: String,
      default: 'units',
      trim: true,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: 0,
      default: 20,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    colorHex: {
      type: String,
      default: '#E5B97E',
    },
    tag: {
      type: String,
      default: '',
    },
    lastAlertSentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

inventoryItemSchema.virtual('status').get(function getStatus() {
  if (this.stock <= 0) return 'out_of_stock';
  if (this.stock < this.lowStockThreshold) return 'low_stock';
  return 'in_stock';
});

inventoryItemSchema.set('toJSON', { virtuals: true });
inventoryItemSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);
