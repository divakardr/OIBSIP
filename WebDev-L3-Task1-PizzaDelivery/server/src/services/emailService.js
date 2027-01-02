const nodemailer = require('nodemailer');
const env = require('../config/env');
const EmailLog = require('../models/EmailLog');

let transporter = null;

function getTransporter() {
  if (!env.hasSmtp) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

function wrapEmailLayout(title, bodyHtml, footerNote = 'PizzaHub — Wood-Fired Artisan Pizza') {
  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
  </head>
  <body style="margin:0;padding:0;background:#FAF7F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1C1917;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E8E0D5;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#C83E2B;padding:24px 32px;color:#FFFFFF;">
                <div style="font-size:22px;font-weight:700;letter-spacing:-0.02em;">PizzaHub</div>
                <div style="font-size:13px;opacity:0.9;margin-top:4px;">${title}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px;line-height:1.6;font-size:15px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background:#FAF7F2;border-top:1px solid #E8E0D5;font-size:12px;color:#78716C;">
                ${footerNote}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

async function sendEmail({ to, subject, type, html, text, actionUrl = '' }) {
  const smtp = getTransporter();
  if (smtp) {
    try {
      const info = await smtp.sendMail({
        from: env.emailFrom,
        to,
        subject,
        html,
        text,
      });
      const previewUrl = nodemailer.getTestMessageUrl(info) || '';
      const log = await EmailLog.create({
        to,
        subject,
        type,
        deliveryMode: 'smtp',
        status: 'sent',
        previewUrl,
        actionUrl,
        html,
        text,
      });
      console.log(`[MAIL] Sent ${type} email to ${to} (${info.messageId})`);
      return log;
    } catch (err) {
      console.error(`[MAIL] Failed to send ${type} email to ${to}:`, err.message);
      const log = await EmailLog.create({
        to,
        subject,
        type,
        deliveryMode: 'smtp',
        status: 'failed',
        actionUrl,
        html,
        text,
        error: err.message,
      });
      return log;
    }
  }

  // Dev / No-SMTP mode: persist in EmailLog so users & admins can inspect and click links
  const log = await EmailLog.create({
    to,
    subject,
    type,
    deliveryMode: 'dev_outbox',
    status: 'logged',
    actionUrl,
    html,
    text,
  });
  console.log(`[MAIL][DEV OUTBOX] ${type} -> ${to} | Subject: ${subject}${actionUrl ? ` | Action: ${actionUrl}` : ''}`);
  return log;
}

async function sendVerificationEmail(user, rawToken) {
  const verifyUrl = `${env.clientUrl}/verify-email/${rawToken}`;
  const html = wrapEmailLayout(
    'Confirm your email address',
    `
      <p style="margin-top:0;">Hi <strong>${user.name}</strong>,</p>
      <p>Welcome to PizzaHub! Please verify your email address to activate your account and start ordering fresh, handcrafted pizzas.</p>
      <p style="margin:28px 0;">
        <a href="${verifyUrl}" style="display:inline-block;background:#C83E2B;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">
          Verify Email Address
        </a>
      </p>
      <p style="font-size:13px;color:#78716C;">Or paste this link into your browser:<br /><a href="${verifyUrl}" style="color:#C83E2B;word-break:break-all;">${verifyUrl}</a></p>
      <p style="font-size:13px;color:#78716C;margin-bottom:0;">This link expires in 24 hours.</p>
    `
  );
  const text = `Hi ${user.name},\n\nVerify your PizzaHub email address: ${verifyUrl}\n\nThis link expires in 24 hours.`;
  return sendEmail({
    to: user.email,
    subject: 'Verify your PizzaHub email address',
    type: 'verification',
    html,
    text,
    actionUrl: verifyUrl,
  });
}

async function sendPasswordResetEmail(user, rawToken) {
  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;
  const html = wrapEmailLayout(
    'Reset your password',
    `
      <p style="margin-top:0;">Hi <strong>${user.name}</strong>,</p>
      <p>We received a request to reset your PizzaHub password. Click the button below to choose a new password.</p>
      <p style="margin:28px 0;">
        <a href="${resetUrl}" style="display:inline-block;background:#C83E2B;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">
          Reset Password
        </a>
      </p>
      <p style="font-size:13px;color:#78716C;">Or paste this link into your browser:<br /><a href="${resetUrl}" style="color:#C83E2B;word-break:break-all;">${resetUrl}</a></p>
      <p style="font-size:13px;color:#78716C;margin-bottom:0;">This link expires in 30 minutes. If you did not request a reset, you can safely ignore this email.</p>
    `
  );
  const text = `Hi ${user.name},\n\nReset your PizzaHub password: ${resetUrl}\n\nThis link expires in 30 minutes.`;
  return sendEmail({
    to: user.email,
    subject: 'Reset your PizzaHub password',
    type: 'password_reset',
    html,
    text,
    actionUrl: resetUrl,
  });
}

async function sendLowStockAlertEmail(items) {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #E8E0D5;font-weight:600;">${item.name}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E8E0D5;text-transform:capitalize;color:#78716C;">${item.category}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E8E0D5;color:${item.stock === 0 ? '#B91C1C' : '#B45309'};font-weight:700;">${item.stock} ${item.unit}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E8E0D5;color:#78716C;">&lt; ${item.lowStockThreshold}</td>
      </tr>`
    )
    .join('');

  const inventoryUrl = `${env.clientUrl}/admin/inventory`;
  const html = wrapEmailLayout(
    'Automated Inventory Alert',
    `
      <p style="margin-top:0;"><strong>${items.length} inventory item${items.length === 1 ? '' : 's'}</strong> ha${items.length === 1 ? 's' : 've'} fallen below the configured low-stock threshold.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E8E0D5;border-radius:10px;overflow:hidden;border-collapse:collapse;font-size:13px;margin:18px 0;">
        <thead>
          <tr style="background:#FAF7F2;text-align:left;">
            <th style="padding:10px 12px;border-bottom:1px solid #E8E0D5;">Item</th>
            <th style="padding:10px 12px;border-bottom:1px solid #E8E0D5;">Category</th>
            <th style="padding:10px 12px;border-bottom:1px solid #E8E0D5;">Current Stock</th>
            <th style="padding:10px 12px;border-bottom:1px solid #E8E0D5;">Threshold</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="margin:24px 0 0;">
        <a href="${inventoryUrl}" style="display:inline-block;background:#1C1917;color:#FFFFFF;text-decoration:none;padding:11px 22px;border-radius:10px;font-weight:600;">
          Open Admin Inventory
        </a>
      </p>
    `,
    'Automated low-stock monitor scheduled with node-cron.'
  );
  const text = [
    `PizzaHub Low Stock Alert (${items.length} items):`,
    ...items.map((i) => `- ${i.name} (${i.category}): ${i.stock} ${i.unit} (threshold < ${i.lowStockThreshold})`),
    `Manage inventory: ${inventoryUrl}`,
  ].join('\n');

  return sendEmail({
    to: env.adminAlertEmail,
    subject: `[PizzaHub Alert] ${items.length} inventory item${items.length === 1 ? '' : 's'} running low`,
    type: 'low_stock_alert',
    html,
    text,
    actionUrl: inventoryUrl,
  });
}

async function sendOrderConfirmationEmail(order) {
  const orderUrl = `${env.clientUrl}/orders/${order._id}`;
  const itemsList = order.items
    .map(
      (i) =>
        `<li style="margin-bottom:6px;"><strong>${i.quantity}x ${i.name}</strong> (${i.size}) — ₹${i.lineTotal.toFixed(0)}</li>`
    )
    .join('');
  const html = wrapEmailLayout(
    `Order Confirmed · ${order.orderNumber}`,
    `
      <p style="margin-top:0;">Hi <strong>${order.customerName}</strong>,</p>
      <p>Your payment is confirmed and our kitchen has received your order <strong>${order.orderNumber}</strong>!</p>
      <ul style="padding-left:20px;">${itemsList}</ul>
      <p style="font-size:16px;"><strong>Total Paid: ₹${order.pricing.total.toFixed(0)}</strong></p>
      <p style="margin:24px 0 0;">
        <a href="${orderUrl}" style="display:inline-block;background:#2E6F40;color:#FFFFFF;text-decoration:none;padding:11px 22px;border-radius:10px;font-weight:600;">
          Track Order Live
        </a>
      </p>
    `
  );
  const text = `Order ${order.orderNumber} confirmed! Total Paid: INR ${order.pricing.total.toFixed(0)}. Track live: ${orderUrl}`;
  return sendEmail({
    to: order.customerEmail,
    subject: `Order confirmed: ${order.orderNumber}`,
    type: 'order_confirmation',
    html,
    text,
    actionUrl: orderUrl,
  });
}

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendLowStockAlertEmail,
  sendOrderConfirmationEmail,
};
