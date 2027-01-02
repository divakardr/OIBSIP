const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');

let razorpayClient = null;
const SIMULATOR_SECRET = env.jwtSecret + '_razorpay_sim';

function getRazorpayClient() {
  if (!env.hasRazorpay) return null;
  if (!razorpayClient) {
    razorpayClient = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return razorpayClient;
}

async function createRazorpayOrder({ amountInRupees, receipt, notes = {} }) {
  const amountPaise = Math.round(amountInRupees * 100);
  const client = getRazorpayClient();

  if (client) {
    const rzpOrder = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      mode: 'live_test',
      keyId: env.razorpay.keyId,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
    };
  }

  // Test-mode simulator when Razorpay API keys are not yet configured in .env
  const orderId = `order_sim_${crypto.randomBytes(8).toString('hex')}`;
  return {
    mode: 'simulator',
    keyId: 'rzp_test_simulator',
    orderId,
    amount: amountPaise,
    currency: 'INR',
  };
}

function generateSimulatorSignature(razorpayOrderId, razorpayPaymentId) {
  return crypto
    .createHmac('sha256', SIMULATOR_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}

function verifyPaymentSignature({ mode, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (mode === 'live_test' && env.hasRazorpay) {
    const expected = crypto
      .createHmac('sha256', env.razorpay.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(razorpaySignature || '', 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  if (mode === 'simulator') {
    const expected = generateSimulatorSignature(razorpayOrderId, razorpayPaymentId);
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(razorpaySignature || '', 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  return false;
}

module.exports = {
  createRazorpayOrder,
  generateSimulatorSignature,
  verifyPaymentSignature,
};
