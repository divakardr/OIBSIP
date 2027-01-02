const InventoryItem = require('../models/InventoryItem');
const StockLog = require('../models/StockLog');
const { AppError } = require('../middleware/errorHandler');
const { emitInventoryUpdated, emitLowStockAlert } = require('../config/socket');

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function getBuilderOptions(req, res, next) {
  try {
    const items = await InventoryItem.find().sort({ category: 1, price: 1, name: 1 });
    const grouped = {
      base: [],
      sauce: [],
      cheese: [],
      veggie: [],
    };
    items.forEach((item) => {
      if (grouped[item.category]) {
        grouped[item.category].push({
          id: item._id,
          name: item.name,
          slug: item.slug,
          category: item.category,
          description: item.description,
          price: item.price,
          stock: item.stock,
          unit: item.unit,
          isAvailable: item.isAvailable && item.stock > 0,
          inStock: item.stock > 0,
          status: item.status,
          colorHex: item.colorHex,
          tag: item.tag,
        });
      }
    });

    res.json({
      options: grouped,
      sizeMultipliers: {
        Regular: 0.85,
        Medium: 1.0,
        Large: 1.35,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listInventoryAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }
    const items = await InventoryItem.find(filter).sort({ category: 1, name: 1 });
    const lowStockCount = items.filter((i) => i.stock < i.lowStockThreshold).length;
    const outOfStockCount = items.filter((i) => i.stock <= 0).length;

    res.json({
      items,
      summary: {
        total: items.length,
        lowStockCount,
        outOfStockCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateInventoryItem(req, res, next) {
  try {
    const item = await InventoryItem.findById(req.params.id);
    if (!item) {
      throw new AppError('Inventory item not found.', 404);
    }

    const previousStock = item.stock;
    const { stock, delta, lowStockThreshold, price, isAvailable, description, note } = req.body;

    if (typeof delta === 'number' && Number.isFinite(delta)) {
      item.stock = Math.max(0, Math.round(item.stock + delta));
    } else if (typeof stock === 'number' && Number.isFinite(stock)) {
      item.stock = Math.max(0, Math.round(stock));
    }

    if (typeof lowStockThreshold === 'number' && lowStockThreshold >= 0) {
      item.lowStockThreshold = Math.round(lowStockThreshold);
    }
    if (typeof price === 'number' && price >= 0) {
      item.price = price;
    }
    if (typeof isAvailable === 'boolean') {
      item.isAvailable = isAvailable;
    }
    if (typeof description === 'string') {
      item.description = description.trim();
    }

    // Reset alert cooldown if item was restocked above threshold
    if (item.stock >= item.lowStockThreshold) {
      item.lastAlertSentAt = null;
    }

    await item.save();

    if (item.stock !== previousStock) {
      const change = item.stock - previousStock;
      await StockLog.create({
        item: item._id,
        itemName: item.name,
        category: item.category,
        change,
        previousStock,
        newStock: item.stock,
        reason: change > 0 ? 'manual_restock' : 'manual_update',
        note: note || `Manual update by ${req.user.name}`,
        performedBy: req.user._id,
      });
    }

    emitInventoryUpdated({ reason: 'manual_update', item });
    if (item.stock < item.lowStockThreshold) {
      emitLowStockAlert([item]);
    }

    res.json({ message: 'Inventory item updated.', item });
  } catch (err) {
    next(err);
  }
}

async function createInventoryItem(req, res, next) {
  try {
    const { name, category, description = '', price, stock = 30, unit = 'units', lowStockThreshold = 15, colorHex = '#E5B97E', tag = '' } = req.body;
    if (!name || !category || price === undefined) {
      throw new AppError('Name, category, and price are required.', 400);
    }
    if (!['base', 'sauce', 'cheese', 'veggie'].includes(category)) {
      throw new AppError('Invalid inventory category.', 400);
    }

    const item = await InventoryItem.create({
      name: String(name).trim(),
      slug: slugify(`${category}-${name}`),
      category,
      description: String(description).trim(),
      price: Number(price),
      stock: Math.max(0, Math.round(Number(stock))),
      unit: String(unit).trim() || 'units',
      lowStockThreshold: Math.max(0, Math.round(Number(lowStockThreshold))),
      colorHex,
      tag,
    });

    await StockLog.create({
      item: item._id,
      itemName: item.name,
      category: item.category,
      change: item.stock,
      previousStock: 0,
      newStock: item.stock,
      reason: 'manual_restock',
      note: `Created by ${req.user.name}`,
      performedBy: req.user._id,
    });

    emitInventoryUpdated({ reason: 'created', item });
    res.status(201).json({ message: 'Inventory item created.', item });
  } catch (err) {
    next(err);
  }
}

async function getStockLogs(req, res, next) {
  try {
    const logs = await StockLog.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('performedBy', 'name email');
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getBuilderOptions,
  listInventoryAdmin,
  updateInventoryItem,
  createInventoryItem,
  getStockLogs,
};
