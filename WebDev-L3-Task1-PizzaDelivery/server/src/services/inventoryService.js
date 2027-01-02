const InventoryItem = require('../models/InventoryItem');
const StockLog = require('../models/StockLog');
const { AppError } = require('../middleware/errorHandler');
const { emitInventoryUpdated, emitLowStockAlert } = require('../config/socket');

function collectIngredientUsage(orderItems) {
  const usage = new Map(); // inventoryItemId -> { qty, name }

  const add = (id, qty, name = '') => {
    if (!id) return;
    const key = id.toString();
    const prev = usage.get(key) || { qty: 0, name };
    usage.set(key, { qty: prev.qty + qty, name: name || prev.name });
  };

  for (const item of orderItems) {
    const qty = item.quantity || 1;
    const c = item.customization;
    if (!c) continue;
    if (c.base?.id) add(c.base.id, qty, c.base.name);
    if (c.sauce?.id) add(c.sauce.id, qty, c.sauce.name);
    if (c.cheese?.id) add(c.cheese.id, qty, c.cheese.name);
    if (Array.isArray(c.veggies)) {
      for (const veg of c.veggies) {
        if (veg?.id) add(veg.id, qty, veg.name);
      }
    }
  }

  return usage;
}

async function verifyStockAvailability(orderItems) {
  const usage = collectIngredientUsage(orderItems);
  const ids = Array.from(usage.keys());
  if (ids.length === 0) return { ok: true, usage };

  const items = await InventoryItem.find({ _id: { $in: ids } });
  const itemMap = new Map(items.map((i) => [i._id.toString(), i]));

  const shortages = [];
  for (const [id, info] of usage.entries()) {
    const dbItem = itemMap.get(id);
    if (!dbItem || !dbItem.isAvailable) {
      shortages.push(`${info.name || 'Selected ingredient'} is currently unavailable`);
    } else if (dbItem.stock < info.qty) {
      shortages.push(
        `${dbItem.name} has only ${dbItem.stock} ${dbItem.unit} left (need ${info.qty})`
      );
    }
  }

  if (shortages.length > 0) {
    throw new AppError(`Insufficient stock: ${shortages.join('; ')}`, 409);
  }

  return { ok: true, usage, itemMap };
}

async function deductStockForOrder(order, performedBy = null) {
  if (order.stockDeducted) return [];

  const usage = collectIngredientUsage(order.items);
  const applied = [];

  try {
    for (const [id, info] of usage.entries()) {
      const updated = await InventoryItem.findOneAndUpdate(
        { _id: id, stock: { $gte: info.qty } },
        { $inc: { stock: -info.qty } },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          `Insufficient stock for ${info.name || 'ingredient'} during order confirmation`,
          409
        );
      }

      applied.push({ id: updated._id, qty: info.qty, item: updated });

      await StockLog.create({
        item: updated._id,
        itemName: updated.name,
        category: updated.category,
        change: -info.qty,
        previousStock: updated.stock + info.qty,
        newStock: updated.stock,
        reason: 'order_deduction',
        orderId: order._id,
        note: `Deducted for order ${order.orderNumber}`,
        performedBy,
      });
    }
  } catch (err) {
    // Compensate any partial decrements if a later ingredient fails
    for (const entry of applied) {
      await InventoryItem.findByIdAndUpdate(entry.id, { $inc: { stock: entry.qty } });
    }
    throw err;
  }

  const updatedItems = applied.map((e) => e.item);
  emitInventoryUpdated({ reason: 'order_deduction', orderNumber: order.orderNumber, items: updatedItems });

  const lowStockItems = updatedItems.filter((i) => i.stock < i.lowStockThreshold);
  if (lowStockItems.length > 0) {
    emitLowStockAlert(lowStockItems);
  }

  return updatedItems;
}

async function getLowStockItems() {
  return InventoryItem.find({
    $expr: { $lt: ['$stock', '$lowStockThreshold'] },
  }).sort({ category: 1, stock: 1 });
}

module.exports = {
  collectIngredientUsage,
  verifyStockAvailability,
  deductStockForOrder,
  getLowStockItems,
};
