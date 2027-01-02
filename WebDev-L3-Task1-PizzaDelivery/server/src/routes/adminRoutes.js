const express = require('express');
const { protect, requireAdmin } = require('../middleware/auth');
const {
  getAdminDashboard,
  getAlertsOverview,
  triggerLowStockCheck,
  togglePizzaAvailability,
} = require('../controllers/adminController');
const {
  listInventoryAdmin,
  updateInventoryItem,
  createInventoryItem,
  getStockLogs,
} = require('../controllers/inventoryController');
const { listAllOrdersAdmin, updateOrderStatusAdmin } = require('../controllers/orderController');
const { listPizzas } = require('../controllers/pizzaController');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/dashboard', getAdminDashboard);

router.get('/inventory', listInventoryAdmin);
router.post('/inventory', createInventoryItem);
router.patch('/inventory/:id', updateInventoryItem);
router.get('/stock-logs', getStockLogs);

router.get('/orders', listAllOrdersAdmin);
router.patch('/orders/:id/status', updateOrderStatusAdmin);

router.get('/pizzas', listPizzas);
router.patch('/pizzas/:id', togglePizzaAvailability);

router.get('/alerts', getAlertsOverview);
router.post('/alerts/check-now', triggerLowStockCheck);

module.exports = router;
