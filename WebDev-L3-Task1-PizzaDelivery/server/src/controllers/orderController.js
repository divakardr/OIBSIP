const Order = require('../models/Order');
const Pizza = require('../models/Pizza');
const InventoryItem = require('../models/InventoryItem');
const { AppError } = require('../middleware/errorHandler');
const { verifyStockAvailability } = require('../services/inventoryService');
const { emitOrderStatusUpdated } = require('../config/socket');

const SIZE_MULTIPLIERS = {
  Regular: 0.85,
  Medium: 1.0,
  Large: 1.35,
};

function generateOrderNumber() {
  const num = Math.floor(100000 + Math.random() * 900000);
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `PH-${datePart}-${num}`;
}

async function resolveOrderItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('Your cart is empty.', 400);
  }

  const resolved = [];
  for (const raw of rawItems) {
    const quantity = Math.max(1, Math.min(20, Math.round(Number(raw.quantity) || 1)));
    const size = SIZE_MULTIPLIERS[raw.size] ? raw.size : 'Medium';
    const mult = SIZE_MULTIPLIERS[size];
    const notes = typeof raw.notes === 'string' ? raw.notes.slice(0, 250) : '';

    if (raw.kind === 'signature') {
      const pizza = await Pizza.findById(raw.pizzaId)
        .populate('recipe.base')
        .populate('recipe.sauce')
        .populate('recipe.cheese')
        .populate('recipe.veggies');

      if (!pizza || !pizza.isAvailable) {
        throw new AppError('One of the selected pizzas is currently unavailable.', 400);
      }

      const unitPrice = Math.round(pizza.basePrice * mult);
      resolved.push({
        kind: 'signature',
        pizzaId: pizza._id,
        name: pizza.name,
        image: pizza.image,
        size,
        quantity,
        unitPrice,
        lineTotal: unitPrice * quantity,
        customization: {
          base: { id: pizza.recipe.base._id, name: pizza.recipe.base.name },
          sauce: { id: pizza.recipe.sauce._id, name: pizza.recipe.sauce.name },
          cheese: { id: pizza.recipe.cheese._id, name: pizza.recipe.cheese.name },
          veggies: pizza.recipe.veggies.map((v) => ({ id: v._id, name: v.name })),
        },
        notes,
      });
    } else if (raw.kind === 'custom') {
      const { baseId, sauceId, cheeseId, veggieIds = [] } = raw.customization || {};
      if (!baseId || !sauceId || !cheeseId) {
        throw new AppError('Custom pizza must include a base, sauce, and cheese.', 400);
      }

      const uniqueVeggies = [...new Set(Array.isArray(veggieIds) ? veggieIds : [])];
      const [base, sauce, cheese, veggies] = await Promise.all([
        InventoryItem.findOne({ _id: baseId, category: 'base' }),
        InventoryItem.findOne({ _id: sauceId, category: 'sauce' }),
        InventoryItem.findOne({ _id: cheeseId, category: 'cheese' }),
        uniqueVeggies.length
          ? InventoryItem.find({ _id: { $in: uniqueVeggies }, category: 'veggie' })
          : Promise.resolve([]),
      ]);

      if (!base || !sauce || !cheese) {
        throw new AppError('Invalid base, sauce, or cheese selection.', 400);
      }

      const rawPrice =
        base.price + sauce.price + cheese.price + veggies.reduce((sum, v) => sum + v.price, 0);
      const unitPrice = Math.round(rawPrice * mult);

      resolved.push({
        kind: 'custom',
        pizzaId: null,
        name: raw.name || `Custom ${base.name} Pizza`,
        image: '/images/veggie-pesto.png',
        size,
        quantity,
        unitPrice,
        lineTotal: unitPrice * quantity,
        customization: {
          base: { id: base._id, name: base.name },
          sauce: { id: sauce._id, name: sauce.name },
          cheese: { id: cheese._id, name: cheese.name },
          veggies: veggies.map((v) => ({ id: v._id, name: v.name })),
        },
        notes,
      });
    } else {
      throw new AppError('Invalid order item type.', 400);
    }
  }

  return resolved;
}

function calculatePricing(items) {
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const deliveryFee = subtotal >= 599 ? 0 : 49;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + tax;
  return { subtotal, deliveryFee, tax, total };
}

async function previewOrderPricing(req, res, next) {
  try {
    const items = await resolveOrderItems(req.body.items);
    await verifyStockAvailability(items);
    const pricing = calculatePricing(items);
    res.json({ items, pricing });
  } catch (err) {
    next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({
      user: req.user._id,
      status: { $ne: 'Pending Payment' },
    }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

async function getOrderById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }
    if (req.user.role !== 'admin' && order.user.toString() !== req.user._id.toString()) {
      throw new AppError('You do not have access to this order.', 403);
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

async function listAllOrdersAdmin(req, res, next) {
  try {
    const filter = { 'payment.status': 'paid' };
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      filter.$or = [
        { orderNumber: { $regex: req.query.search, $options: 'i' } },
        { customerName: { $regex: req.query.search, $options: 'i' } },
        { customerEmail: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(150);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

async function updateOrderStatusAdmin(req, res, next) {
  try {
    const { status, note = '' } = req.body;
    const allowedStatuses = ['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered', 'Cancelled'];
    if (!allowedStatuses.includes(status)) {
      throw new AppError(`Invalid order status: ${status}`, 400);
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    order.status = status;
    order.statusHistory.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedAt: new Date(),
      updatedBy: req.user._id,
    });
    await order.save();

    emitOrderStatusUpdated(order);

    res.json({ message: `Order ${order.orderNumber} updated to "${status}".`, order });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  generateOrderNumber,
  resolveOrderItems,
  calculatePricing,
  previewOrderPricing,
  getMyOrders,
  getOrderById,
  listAllOrdersAdmin,
  updateOrderStatusAdmin,
};
