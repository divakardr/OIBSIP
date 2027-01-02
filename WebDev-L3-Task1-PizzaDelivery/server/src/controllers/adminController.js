const Order = require('../models/Order');
const User = require('../models/User');
const InventoryItem = require('../models/InventoryItem');
const Pizza = require('../models/Pizza');
const EmailLog = require('../models/EmailLog');
const { runLowStockCheck, getCronStatus } = require('../services/stockCron');
const { AppError } = require('../middleware/errorHandler');

async function getAdminDashboard(req, res, next) {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      paidOrders,
      activeOrdersCount,
      todayOrders,
      totalUsers,
      inventoryItems,
      recentOrders,
      recentAlerts,
    ] = await Promise.all([
      Order.find({ 'payment.status': 'paid' }).select('pricing createdAt status'),
      Order.countDocuments({
        'payment.status': 'paid',
        status: { $in: ['Order Received', 'In Kitchen', 'Sent to Delivery'] },
      }),
      Order.find({ 'payment.status': 'paid', createdAt: { $gte: todayStart } }).select('pricing'),
      User.countDocuments({ role: 'user' }),
      InventoryItem.find().sort({ stock: 1 }),
      Order.find({ 'payment.status': 'paid' }).sort({ createdAt: -1 }).limit(6),
      EmailLog.find({ type: 'low_stock_alert' }).sort({ createdAt: -1 }).limit(5),
    ]);

    const totalRevenue = paidOrders.reduce((s, o) => s + (o.pricing?.total || 0), 0);
    const todayRevenue = todayOrders.reduce((s, o) => s + (o.pricing?.total || 0), 0);
    const lowStockItems = inventoryItems.filter((i) => i.stock < i.lowStockThreshold);

    const statusCounts = {
      'Order Received': 0,
      'In Kitchen': 0,
      'Sent to Delivery': 0,
      Delivered: 0,
    };
    paidOrders.forEach((o) => {
      if (statusCounts[o.status] !== undefined) statusCounts[o.status] += 1;
    });

    res.json({
      kpis: {
        totalRevenue,
        todayRevenue,
        todayOrders: todayOrders.length,
        totalOrders: paidOrders.length,
        activeOrders: activeOrdersCount,
        totalUsers,
        lowStockCount: lowStockItems.length,
        outOfStockCount: inventoryItems.filter((i) => i.stock <= 0).length,
      },
      statusCounts,
      lowStockItems,
      recentOrders,
      recentAlerts,
      cron: getCronStatus(),
    });
  } catch (err) {
    next(err);
  }
}

async function getAlertsOverview(req, res, next) {
  try {
    const [lowStockItems, emailLogs] = await Promise.all([
      InventoryItem.find({ $expr: { $lt: ['$stock', '$lowStockThreshold'] } }).sort({ stock: 1 }),
      EmailLog.find().sort({ createdAt: -1 }).limit(40),
    ]);
    res.json({
      cron: getCronStatus(),
      lowStockItems,
      emailLogs,
    });
  } catch (err) {
    next(err);
  }
}

async function triggerLowStockCheck(req, res, next) {
  try {
    const force = req.body?.force !== false;
    const result = await runLowStockCheck({ force });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function togglePizzaAvailability(req, res, next) {
  try {
    const pizza = await Pizza.findById(req.params.id);
    if (!pizza) throw new AppError('Pizza not found.', 404);
    if (typeof req.body.isAvailable === 'boolean') {
      pizza.isAvailable = req.body.isAvailable;
    }
    if (typeof req.body.basePrice === 'number' && req.body.basePrice >= 0) {
      pizza.basePrice = req.body.basePrice;
    }
    if (typeof req.body.isFeatured === 'boolean') {
      pizza.isFeatured = req.body.isFeatured;
    }
    await pizza.save();
    res.json({ message: 'Pizza updated.', pizza });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminDashboard,
  getAlertsOverview,
  triggerLowStockCheck,
  togglePizzaAvailability,
};
