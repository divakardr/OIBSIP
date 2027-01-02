const crypto = require('crypto');
const env = require('../config/env');
const Order = require('../models/Order');
const { AppError } = require('../middleware/errorHandler');
const { resolveOrderItems, calculatePricing, generateOrderNumber } = require('./orderController');
const { verifyStockAvailability, deductStockForOrder } = require('../services/inventoryService');
const {
  createRazorpayOrder,
  generateSimulatorSignature,
  verifyPaymentSignature,
} = require('../services/razorpayService');
const { sendOrderConfirmationEmail } = require('../services/emailService');
const { emitOrderCreated } = require('../config/socket');

function getPaymentConfig(req, res) {
  const isLiveKey = env.razorpay.keyId.startsWith('rzp_live_');
  res.json({
    mode: env.hasRazorpay ? 'live_test' : 'simulator',
    environment: env.hasRazorpay ? (isLiveKey ? 'live' : 'test') : 'simulator',
    hasKeys: env.hasRazorpay,
  });
}

async function createPaymentOrder(req, res, next) {
  try {
    const { items: rawItems, deliveryAddress, customerPhone } = req.body;

    if (!deliveryAddress?.line1 || !deliveryAddress?.city || !deliveryAddress?.pincode) {
      throw new AppError('Please provide a complete delivery address (street, city, and pincode).', 400);
    }

    const items = await resolveOrderItems(rawItems);
    await verifyStockAvailability(items);
    const pricing = calculatePricing(items);
    const orderNumber = generateOrderNumber();

    const rzp = await createRazorpayOrder({
      amountInRupees: pricing.total,
      receipt: orderNumber,
      notes: {
        userId: req.user._id.toString(),
        email: req.user.email,
      },
    });

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhone: customerPhone || req.user.phone || '',
      deliveryAddress: {
        line1: String(deliveryAddress.line1).trim(),
        line2: String(deliveryAddress.line2 || '').trim(),
        city: String(deliveryAddress.city).trim(),
        state: String(deliveryAddress.state || '').trim(),
        pincode: String(deliveryAddress.pincode).trim(),
      },
      items,
      pricing,
      status: 'Pending Payment',
      statusHistory: [
        {
          status: 'Pending Payment',
          note: 'Order created and awaiting payment confirmation.',
          updatedAt: new Date(),
        },
      ],
      payment: {
        method: 'razorpay',
        mode: rzp.mode,
        status: 'pending',
        razorpayOrderId: rzp.orderId,
      },
      stockDeducted: false,
    });

    // Save address/phone to profile if not set yet
    if (!req.user.address?.line1) {
      req.user.address = order.deliveryAddress;
      if (customerPhone) req.user.phone = customerPhone;
      await req.user.save();
    }

    res.status(201).json({
      orderId: order._id,
      orderNumber: order.orderNumber,
      pricing,
      razorpay: {
        mode: rzp.mode,
        keyId: rzp.keyId,
        orderId: rzp.orderId,
        amount: rzp.amount,
        currency: rzp.currency,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function simulateSuccessSignature(req, res, next) {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId);
    if (!order) throw new AppError('Order not found.', 404);
    if (order.user.toString() !== req.user._id.toString()) {
      throw new AppError('Forbidden.', 403);
    }
    if (order.payment.mode !== 'simulator') {
      throw new AppError('Simulator endpoint is only available when Razorpay test simulator mode is active.', 400);
    }

    const razorpayPaymentId = `pay_sim_${crypto.randomBytes(8).toString('hex')}`;
    const razorpaySignature = generateSimulatorSignature(order.payment.razorpayOrderId, razorpayPaymentId);

    res.json({
      razorpay_order_id: order.payment.razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    });
  } catch (err) {
    next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }
    if (order.user.toString() !== req.user._id.toString()) {
      throw new AppError('You do not have access to this order.', 403);
    }
    if (order.payment.status === 'paid') {
      return res.json({ message: 'Order already confirmed.', order });
    }

    const isValid = verifyPaymentSignature({
      mode: order.payment.mode,
      razorpayOrderId: razorpay_order_id || order.payment.razorpayOrderId,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!isValid) {
      order.payment.status = 'failed';
      await order.save();
      throw new AppError('Payment signature verification failed. Order was not confirmed.', 400);
    }

    // Atomically validate and deduct inventory stock before confirming
    await deductStockForOrder(order, req.user._id);

    order.payment.status = 'paid';
    order.payment.razorpayPaymentId = razorpay_payment_id;
    order.payment.razorpaySignature = razorpay_signature;
    order.payment.paidAt = new Date();
    order.stockDeducted = true;
    order.status = 'Order Received';
    order.statusHistory.push({
      status: 'Order Received',
      note: `Payment confirmed (${order.payment.mode === 'live_test' ? 'Razorpay Test' : 'Razorpay Test Simulator'}).`,
      updatedAt: new Date(),
      updatedBy: req.user._id,
    });

    await order.save();

    // Real-time update to admin panel and user dashboard
    emitOrderCreated(order);

    // Send confirmation email asynchronously (do not fail response if mail fails)
    sendOrderConfirmationEmail(order).catch((e) =>
      console.error('[MAIL] Order confirmation failed:', e.message)
    );

    return res.json({
      message: 'Payment verified and order placed successfully!',
      order,
    });
  } catch (err) {
    next(err);
  }
}

async function markPaymentFailed(req, res, next) {
  try {
    const { orderId, reason = 'Payment cancelled by user' } = req.body;
    const order = await Order.findById(orderId);
    if (!order) throw new AppError('Order not found.', 404);
    if (order.user.toString() !== req.user._id.toString()) {
      throw new AppError('Forbidden.', 403);
    }
    if (order.payment.status !== 'paid') {
      order.payment.status = 'failed';
      order.status = 'Cancelled';
      order.statusHistory.push({
        status: 'Cancelled',
        note: reason,
        updatedAt: new Date(),
      });
      await order.save();
    }
    res.json({ message: 'Payment marked as failed.', order });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPaymentConfig,
  createPaymentOrder,
  simulateSuccessSignature,
  verifyPayment,
  markPaymentFailed,
};
