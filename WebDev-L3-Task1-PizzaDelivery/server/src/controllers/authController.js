const crypto = require('crypto');
const User = require('../models/User');
const EmailLog = require('../models/EmailLog');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function generateRawToken() {
  return crypto.randomBytes(32).toString('hex');
}

async function registerUser(req, res, next) {
  try {
    const { name, email, password, phone = '', address = {} } = req.body;
    if (!name || !email || !password) {
      throw new AppError('Name, email, and password are required.', 400);
    }
    if (String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const rawToken = generateRawToken();
    const verificationTokenHash = hashToken(rawToken);
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Explicitly hardcode role: 'user' — admin accounts cannot be created here
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      phone: String(phone).trim(),
      address: {
        line1: String(address.line1 || '').trim(),
        line2: String(address.line2 || '').trim(),
        city: String(address.city || '').trim(),
        state: String(address.state || '').trim(),
        pincode: String(address.pincode || '').trim(),
      },
      role: 'user',
      isVerified: false,
      verificationTokenHash,
      verificationTokenExpires,
    });

    const emailLog = await sendVerificationEmail(user, rawToken);

    res.status(201).json({
      message:
        emailLog.status === 'failed'
          ? 'Account created, but sending the verification email failed. You can verify directly using the link below or check your SMTP settings.'
          : 'Registration successful! Please check your email to verify your account before logging in.',
      email: user.email,
      emailStatus: emailLog.status,
      ...(env.enableDevOutbox && (!env.hasSmtp || emailLog.status === 'failed')
        ? {
            devPreview: {
              verifyUrl: `${env.clientUrl}/verify-email/${rawToken}`,
              emailLogId: emailLog._id,
              reason: emailLog.status === 'failed' ? emailLog.error : 'no_smtp',
            },
          }
        : {}),
    });
  } catch (err) {
    next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const { token } = req.params;
    if (!token) {
      throw new AppError('Verification token is required.', 400);
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      verificationTokenHash: tokenHash,
      verificationTokenExpires: { $gt: new Date() },
    }).select('+verificationTokenHash +verificationTokenExpires');

    if (!user) {
      throw new AppError('Verification link is invalid or has expired. Please request a new one.', 400);
    }

    if (user.isVerified) {
      return res.json({
        message: 'Email verified successfully! You can now sign in to PizzaHub.',
        email: user.email,
      });
    }

    user.isVerified = true;
    // Short grace window so duplicate requests (e.g., email scanners or browser reloads) succeed cleanly
    user.verificationTokenExpires = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();

    res.json({
      message: 'Email verified successfully! You can now sign in to PizzaHub.',
      email: user.email,
    });
  } catch (err) {
    next(err);
  }
}

async function resendVerification(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      throw new AppError('Email is required.', 400);
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim(), role: 'user' });
    if (!user) {
      // Do not reveal account existence
      return res.json({
        message: 'If an unverified account exists for that email, a new verification link has been sent.',
      });
    }
    if (user.isVerified) {
      return res.json({ message: 'Your email is already verified. You can log in now.' });
    }

    const rawToken = generateRawToken();
    user.verificationTokenHash = hashToken(rawToken);
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const emailLog = await sendVerificationEmail(user, rawToken);

    return res.json({
      message:
        emailLog.status === 'failed'
          ? 'Could not deliver via SMTP. Use the verification link below or check your SMTP configuration.'
          : 'A new verification link has been sent to your email address.',
      emailStatus: emailLog.status,
      ...(env.enableDevOutbox && (!env.hasSmtp || emailLog.status === 'failed')
        ? {
            devPreview: {
              verifyUrl: `${env.clientUrl}/verify-email/${rawToken}`,
              emailLogId: emailLog._id,
              reason: emailLog.status === 'failed' ? emailLog.error : 'no_smtp',
            },
          }
        : {}),
    });
  } catch (err) {
    next(err);
  }
}

async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const user = await User.findOne({
      email: String(email).toLowerCase().trim(),
      role: 'user',
    }).select('+password');

    if (!user || !(await user.comparePassword(String(password)))) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: 'Please verify your email address before logging in.',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      });
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({
      message: 'Logged in successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

async function loginAdmin(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Admin email and password are required.', 400);
    }

    const admin = await User.findOne({
      email: String(email).toLowerCase().trim(),
      role: 'admin',
    }).select('+password');

    if (!admin || !(await admin.comparePassword(String(password)))) {
      throw new AppError('Invalid admin credentials.', 401);
    }

    const token = signToken(admin);
    setAuthCookie(res, token);

    return res.json({
      message: 'Admin authenticated.',
      token,
      user: admin.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      throw new AppError('Please enter your email address.', 400);
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail, role: 'user' });

    let devPreview;
    if (user) {
      const rawToken = generateRawToken();
      user.resetPasswordTokenHash = hashToken(rawToken);
      user.resetPasswordTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const emailLog = await sendPasswordResetEmail(user, rawToken);
      if (env.enableDevOutbox && !env.hasSmtp) {
        devPreview = {
          resetUrl: `${env.clientUrl}/reset-password/${rawToken}`,
          emailLogId: emailLog._id,
        };
      }
    }

    res.json({
      message: 'If an account matches that email, a password reset link has been sent.',
      ...(devPreview ? { devPreview } : {}),
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token } = req.params;
    const { password } = req.body;
    if (!token || !password) {
      throw new AppError('Reset token and new password are required.', 400);
    }
    if (String(password).length < 6) {
      throw new AppError('New password must be at least 6 characters long.', 400);
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordTokenExpires: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordTokenExpires +password');

    if (!user) {
      throw new AppError('Password reset link is invalid or has expired.', 400);
    }

    user.password = String(password);
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordTokenExpires = undefined;
    await user.save();

    res.json({ message: 'Password updated successfully! You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  res.json({ user: req.user.toSafeObject() });
}

async function updateProfile(req, res, next) {
  try {
    const { name, phone, address } = req.body;
    if (name) req.user.name = String(name).trim();
    if (phone !== undefined) req.user.phone = String(phone).trim();
    if (address && typeof address === 'object') {
      req.user.address = {
        line1: String(address.line1 || '').trim(),
        line2: String(address.line2 || '').trim(),
        city: String(address.city || '').trim(),
        state: String(address.state || '').trim(),
        pincode: String(address.pincode || '').trim(),
      };
    }
    await req.user.save();
    res.json({ message: 'Profile updated.', user: req.user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully.' });
}

async function getDevOutbox(req, res, next) {
  try {
    if (!env.enableDevOutbox) {
      throw new AppError('Dev outbox is disabled.', 404);
    }
    const email = req.query.email ? String(req.query.email).toLowerCase().trim() : null;
    const filter = email
      ? { to: email, type: { $in: ['verification', 'password_reset', 'order_confirmation'] } }
      : { type: { $in: ['verification', 'password_reset', 'order_confirmation'] } };

    const emails = await EmailLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(15)
      .select('to subject type status deliveryMode actionUrl createdAt');

    res.json({ emails, smtpEnabled: env.hasSmtp });
  } catch (err) {
    next(err);
  }
}

module.exports = {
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
};
