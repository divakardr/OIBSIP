const express = require('express');
const { previewOrderPricing, getMyOrders, getOrderById } = require('../controllers/orderController');
const { protect, requireUser } = require('../middleware/auth');

const router = express.Router();

router.use(protect, requireUser);

router.post('/preview', previewOrderPricing);
router.get('/my', getMyOrders);
router.get('/:id', getOrderById);

module.exports = router;
