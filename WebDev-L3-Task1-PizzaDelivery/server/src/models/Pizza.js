const mongoose = require('mongoose');

const pizzaSchema = new mongoose.Schema(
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
    description: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: '/images/margherita.png',
    },
    basePrice: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      enum: ['Classic', 'Specialty', 'Vegetarian', 'Spicy'],
      default: 'Classic',
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    prepTimeMins: {
      type: Number,
      default: 20,
    },
    calories: {
      type: Number,
      default: 720,
    },
    recipe: {
      base: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
      sauce: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
      cheese: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
      veggies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' }],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pizza', pizzaSchema);
