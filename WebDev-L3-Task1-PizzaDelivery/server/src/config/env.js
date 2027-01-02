const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pizzahub',
  jwtSecret: process.env.JWT_SECRET || 'pizzahub-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminName: process.env.ADMIN_NAME || 'PizzaHub Admin',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@pizzahub.local').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  emailFrom: process.env.EMAIL_FROM || 'PizzaHub <no-reply@pizzahub.local>',
  adminAlertEmail: (process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_EMAIL || 'admin@pizzahub.local').toLowerCase(),
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },
  stockAlertCron: process.env.STOCK_ALERT_CRON || '*/15 * * * *',
  stockAlertCooldownMinutes: parseInt(process.env.STOCK_ALERT_COOLDOWN_MINUTES, 10) || 60,
  enableDevOutbox: process.env.ENABLE_DEV_OUTBOX === 'true' || process.env.NODE_ENV !== 'production',
};

env.hasSmtp = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
env.hasRazorpay = Boolean(env.razorpay.keyId && env.razorpay.keySecret);

module.exports = env;
