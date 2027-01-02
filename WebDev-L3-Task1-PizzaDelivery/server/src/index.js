const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const connectDB = require('./config/db');
const { initSocket } = require('./config/socket');
const { seedDatabase } = require('./seeds/seedData');
const { startStockAlertCron } = require('./services/stockCron');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const pizzaRoutes = require('./routes/pizzaRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const server = http.createServer(app);

// Security & middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (!env.isProd) {
  app.use(morgan('dev'));
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'PizzaHub API',
    env: env.nodeEnv,
    razorpayMode: env.hasRazorpay ? 'live_test' : 'simulator',
    smtpEnabled: env.hasSmtp,
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/pizzas', pizzaRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

// Socket.IO
initSocket(server);

async function start() {
  await connectDB();
  await seedDatabase({ quiet: false });
  startStockAlertCron();

  server.listen(env.port, () => {
    console.log(`\n🍕 PizzaHub API server running on http://localhost:${env.port}`);
    console.log(`   Client URL:    ${env.clientUrl}`);
    console.log(
      `   Razorpay Mode: ${
        env.hasRazorpay
          ? env.razorpay.keyId.startsWith('rzp_live_')
            ? 'Live Checkout SDK'
            : 'Live Test Checkout SDK'
          : 'Built-in Test Simulator (HMAC-SHA256)'
      }`
    );
    console.log(`   Email Mode:    ${env.hasSmtp ? `SMTP (${env.smtp.host})` : 'Dev Outbox (logged to DB & console)'}`);
    console.log(`   Admin Login:   ${env.adminEmail} / ${env.adminPassword}\n`);
  });
}

start().catch((err) => {
  console.error('[SERVER] Fatal startup error:', err);
  process.exit(1);
});
