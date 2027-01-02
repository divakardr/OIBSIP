const cron = require('node-cron');
const env = require('../config/env');
const InventoryItem = require('../models/InventoryItem');
const { sendLowStockAlertEmail } = require('./emailService');
const { emitLowStockAlert } = require('../config/socket');

let scheduledTask = null;
const cronState = {
  expression: env.stockAlertCron,
  cooldownMinutes: env.stockAlertCooldownMinutes,
  lastRunAt: null,
  lastAlertCount: 0,
  lastStatus: 'idle',
  lastError: null,
};

async function runLowStockCheck({ force = false } = {}) {
  cronState.lastRunAt = new Date().toISOString();
  try {
    const lowItems = await InventoryItem.find({
      $expr: { $lt: ['$stock', '$lowStockThreshold'] },
    }).sort({ category: 1, stock: 1 });

    if (lowItems.length === 0) {
      cronState.lastAlertCount = 0;
      cronState.lastStatus = 'ok_all_healthy';
      cronState.lastError = null;
      return { checked: true, lowItems: [], emailSent: false, message: 'All inventory items are above threshold.' };
    }

    const cooldownMs = cronState.cooldownMinutes * 60 * 1000;
    const now = Date.now();
    const itemsToNotify = force
      ? lowItems
      : lowItems.filter(
          (item) => !item.lastAlertSentAt || now - new Date(item.lastAlertSentAt).getTime() >= cooldownMs
        );

    emitLowStockAlert(lowItems);

    if (itemsToNotify.length === 0) {
      cronState.lastAlertCount = lowItems.length;
      cronState.lastStatus = 'cooldown_skipped';
      cronState.lastError = null;
      return {
        checked: true,
        lowItems,
        emailSent: false,
        message: `${lowItems.length} item(s) low, already alerted within ${cronState.cooldownMinutes}m cooldown.`,
      };
    }

    const emailLog = await sendLowStockAlertEmail(itemsToNotify);
    const ids = itemsToNotify.map((i) => i._id);
    await InventoryItem.updateMany({ _id: { $in: ids } }, { $set: { lastAlertSentAt: new Date() } });

    cronState.lastAlertCount = itemsToNotify.length;
    cronState.lastStatus = 'alert_sent';
    cronState.lastError = null;

    return {
      checked: true,
      lowItems: itemsToNotify,
      emailSent: true,
      emailLogId: emailLog._id,
      message: `Sent low-stock alert for ${itemsToNotify.length} item(s) to ${env.adminAlertEmail}.`,
    };
  } catch (err) {
    cronState.lastStatus = 'error';
    cronState.lastError = err.message;
    console.error('[CRON] Low-stock check error:', err.message);
    return { checked: false, lowItems: [], emailSent: false, error: err.message };
  }
}

function startStockAlertCron() {
  if (scheduledTask) {
    scheduledTask.stop();
  }
  const expression = cron.validate(env.stockAlertCron) ? env.stockAlertCron : '*/15 * * * *';
  cronState.expression = expression;

  scheduledTask = cron.schedule(expression, async () => {
    console.log(`[CRON] Running scheduled low-stock check (${expression})`);
    await runLowStockCheck({ force: false });
  });

  console.log(`[CRON] Low-stock alert job scheduled: "${expression}" (cooldown ${cronState.cooldownMinutes}m)`);
  return scheduledTask;
}

function getCronStatus() {
  return { ...cronState, recipient: env.adminAlertEmail, smtpEnabled: env.hasSmtp };
}

module.exports = {
  startStockAlertCron,
  runLowStockCheck,
  getCronStatus,
};
