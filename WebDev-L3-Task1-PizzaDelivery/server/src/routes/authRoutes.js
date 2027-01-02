const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  registerUser,
  verifyEmail,
  resendVerification,
  loginUser,
  loginAdmin,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  logout,
  getDevOutbox,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again in a few minutes.' },
});

router.post('/register', authLimiter, registerUser);
router.get('/verify-email/:token', verifyEmail);
router.post('/resend-verification', authLimiter, resendVerification);
router.post('/login', authLimiter, loginUser);
router.post('/admin/login', authLimiter, loginAdmin);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPassword);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.patch('/me', protect, updateProfile);
router.get('/dev-outbox', getDevOutbox);

module.exports = router;
