const express = require('express');
const {
  getPaymentConfig,
  createPaymentOrder,
  simulateSuccessSignature,
  verifyPayment,
  markPaymentFailed,
} = require('../controllers/paymentController');
const { protect, requireUser } = require('../middleware/auth');

const router = express.Router();

router.get('/config', getPaymentConfig);

router.use(protect, requireUser);

router.post('/create-order', createPaymentOrder);
router.post('/simulate-signature', simulateSuccessSignature);
router.post('/verify', verifyPayment);
router.post('/fail', markPaymentFailed);

module.exports = router;
