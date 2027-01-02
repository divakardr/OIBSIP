const mongoose = require('mongoose');

const ORDER_STATUSES = [
  'Pending Payment',
  'Order Received',
  'In Kitchen',
  'Sent to Delivery',
  'Delivered',
  'Cancelled',
];

const orderItemSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      enum: ['signature', 'custom'],
      required: true,
    },
    pizzaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pizza',
      default: null,
    },
    name: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      default: '/images/margherita.png',
    },
    size: {
      type: String,
      enum: ['Regular', 'Medium', 'Large'],
      default: 'Medium',
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    customization: {
      base: {
        id: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
        name: String,
      },
      sauce: {
        id: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
        name: String,
      },
      cheese: {
        id: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
        name: String,
      },
      veggies: [
        {
          id: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
          name: String,
        },
      ],
    },
    notes: {
      type: String,
      default: '',
      maxlength: 250,
    },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    customerName: {
      type: String,
      required: true,
    },
    customerEmail: {
      type: String,
      required: true,
    },
    customerPhone: {
      type: String,
      default: '',
    },
    deliveryAddress: {
      line1: { type: String, required: true },
      line2: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, default: '' },
      pincode: { type: String, required: true },
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(val) => val.length > 0, 'Order must contain at least one item'],
    },
    pricing: {
      subtotal: { type: Number, required: true },
      deliveryFee: { type: Number, required: true, default: 0 },
      tax: { type: Number, required: true, default: 0 },
      total: { type: Number, required: true },
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Pending Payment',
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    payment: {
      method: { type: String, default: 'razorpay' },
      mode: { type: String, enum: ['live_test', 'simulator'], default: 'simulator' },
      status: {
        type: String,
        enum: ['pending', 'paid', 'failed'],
        default: 'pending',
      },
      razorpayOrderId: { type: String, default: '' },
      razorpayPaymentId: { type: String, default: '' },
      razorpaySignature: { type: String, default: '' },
      paidAt: { type: Date, default: null },
    },
    stockDeducted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

orderSchema.statics.STATUSES = ORDER_STATUSES;

module.exports = mongoose.model('Order', orderSchema);
