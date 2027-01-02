const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./env');
const User = require('../models/User');

let ioInstance = null;

function parseCookies(cookieHeader = '') {
  const cookies = {};
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[key] = val;
    }
  });
  return cookies;
}

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || '');
      const authToken = socket.handshake.auth?.token;
      const bearer = socket.handshake.headers?.authorization?.startsWith('Bearer ')
        ? socket.handshake.headers.authorization.slice(7)
        : null;
      const token = authToken || bearer || cookies.pizzahub_token;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('_id name email role isVerified');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      };
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { id, role } = socket.user;
    if (role === 'admin') {
      socket.join('admin');
    } else {
      socket.join(`user:${id}`);
    }

    socket.on('order:subscribe', (orderId) => {
      if (typeof orderId === 'string' && /^[a-f0-9]{24}$/i.test(orderId)) {
        if (role === 'admin') {
          socket.join(`order:${orderId}`);
        }
      }
    });

    socket.on('disconnect', () => {
      // Rooms are cleaned up automatically by Socket.IO
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitOrderCreated(order) {
  if (!ioInstance) return;
  ioInstance.to('admin').emit('order:created', order);
  if (order.user) {
    const userId = typeof order.user === 'object' ? order.user._id || order.user.id : order.user;
    ioInstance.to(`user:${userId}`).emit('order:created', order);
  }
}

function emitOrderStatusUpdated(order) {
  if (!ioInstance) return;
  ioInstance.to('admin').emit('order:statusUpdated', order);
  if (order.user) {
    const userId = typeof order.user === 'object' ? order.user._id || order.user.id : order.user;
    ioInstance.to(`user:${userId}`).emit('order:statusUpdated', order);
  }
}

function emitInventoryUpdated(payload) {
  if (!ioInstance) return;
  ioInstance.to('admin').emit('inventory:updated', payload);
}

function emitLowStockAlert(items) {
  if (!ioInstance) return;
  ioInstance.to('admin').emit('inventory:lowStock', { items, checkedAt: new Date().toISOString() });
}

module.exports = {
  initSocket,
  getIO,
  emitOrderCreated,
  emitOrderStatusUpdated,
  emitInventoryUpdated,
  emitLowStockAlert,
};
