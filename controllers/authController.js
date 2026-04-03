const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const OtpCode = require('../models/OtpCode');
const RefreshToken = require('../models/RefreshToken');
const User = require('../models/User');
const sendSMS = require('../services/smsService');
const { normalizePhone } = require('../utils/phoneUtils');

const ALLOWED_ROLES = ['buyer', 'seller', 'landlord', 'agent', 'admin'];
const ALLOWED_PURPOSES = ['login', 'signup', 'verify_phone'];

function getAdminBootstrapPhones() {
  return (process.env.ADMIN_BOOTSTRAP_PHONES || '')
    .split(',')
    .map((phone) => normalizePhone(phone))
    .filter(Boolean);
}

function hashCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

function generateOtp(length = 6) {
  const digits = '0123456789';
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }
  return code;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex');
}

function publicUser(userDoc) {
  return {
    id: userDoc._id,
    phone: userDoc.phone,
    firstName: userDoc.firstName || null,
    lastName: userDoc.lastName || null,
    email: userDoc.email || null,
    roles: userDoc.roles || [],
    primaryRole: userDoc.primaryRole || null,
    preferredLanguage: userDoc.preferredLanguage || 'en',
    status: userDoc.status,
    isPhoneVerified: userDoc.isPhoneVerified,
    lastLoginAt: userDoc.lastLoginAt || null
  };
}

function issueAccessToken(userDoc) {
  if (!process.env.JWT_SECRET) {
    const error = new Error('JWT auth misconfigured: missing JWT_SECRET');
    error.statusCode = 503;
    throw error;
  }

  return jwt.sign(
    {
      sub: String(userDoc._id),
      phone: userDoc.phone,
      roles: userDoc.roles,
      primaryRole: userDoc.primaryRole
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return String(forwarded).split(',')[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || null;
}

async function issueAuthTokens(userDoc, req) {
  const accessToken = issueAccessToken(userDoc);
  const rawRefreshToken = generateRefreshToken();
  const tokenHash = hashToken(rawRefreshToken);

  const ttlDays = Math.max(1, Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30));
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId: userDoc._id,
    tokenHash,
    expiresAt,
    createdByIp: getClientIp(req)
  });

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    refreshTokenExpiresAt: expiresAt
  };
}

exports.requestOtp = async (req, res) => {
  try {
    const { phone, purpose = 'login', role = 'buyer' } = req.body;
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return res.status(400).json({ error: 'Valid phone is required' });
    }

    if (!ALLOWED_PURPOSES.includes(purpose)) {
      return res.status(400).json({ error: 'Invalid purpose' });
    }

    if (role && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const otpLength = Math.max(4, Number(process.env.OTP_LENGTH || 6));
    const ttlMinutes = Math.max(1, Number(process.env.OTP_EXPIRY_MINUTES || 5));
    const minIntervalSeconds = Math.max(0, Number(process.env.OTP_MIN_REQUEST_INTERVAL_SECONDS || 30));

    const recentOtp = await OtpCode.findOne({
      phone: normalizedPhone,
      purpose
    }).sort({ createdAt: -1 });

    if (recentOtp) {
      const elapsedMs = Date.now() - new Date(recentOtp.createdAt).getTime();
      if (elapsedMs < minIntervalSeconds * 1000) {
        return res.status(429).json({
          error: `Please wait ${Math.ceil((minIntervalSeconds * 1000 - elapsedMs) / 1000)} seconds before requesting another OTP`
        });
      }
    }

    const code = generateOtp(otpLength);
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    await OtpCode.deleteMany({
      phone: normalizedPhone,
      purpose,
      consumedAt: null
    });

    await OtpCode.create({
      phone: normalizedPhone,
      purpose,
      codeHash: hashCode(code),
      expiresAt
    });

    await sendSMS({
      to: normalizedPhone,
      message: `Your Shega verification code is ${code}. It expires in ${ttlMinutes} minutes.`
    });

    const response = {
      message: 'OTP sent',
      phone: normalizedPhone,
      expiresAt
    };

    const exposeOtpForTesting = process.env.OTP_DEBUG_EXPOSE === 'true' || process.env.SMS_ENABLED === 'false';
    if (exposeOtpForTesting) {
      response.otpCode = code;
    }

    return res.json(response);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const {
      phone,
      code,
      purpose = 'login',
      role = 'buyer',
      firstName,
      lastName,
      email,
      preferredLanguage
    } = req.body;

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return res.status(400).json({ error: 'Valid phone is required' });
    }

    if (!code) {
      return res.status(400).json({ error: 'OTP code is required' });
    }

    if (!ALLOWED_PURPOSES.includes(purpose)) {
      return res.status(400).json({ error: 'Invalid purpose' });
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    if (role === 'admin') {
      const adminPhones = getAdminBootstrapPhones();
      if (!adminPhones.includes(normalizedPhone)) {
        return res.status(403).json({ error: 'Admin role is restricted' });
      }
    }

    const otpRecord = await OtpCode.findOne({
      phone: normalizedPhone,
      purpose,
      consumedAt: null
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({ error: 'OTP not found or already used' });
    }

    if (otpRecord.expiresAt < new Date()) {
      return res.status(400).json({ error: 'OTP expired' });
    }

    const maxAttempts = Math.max(1, Number(process.env.OTP_MAX_ATTEMPTS || 5));
    const matches = hashCode(code) === otpRecord.codeHash;

    if (!matches) {
      otpRecord.attempts += 1;
      if (otpRecord.attempts >= maxAttempts) {
        otpRecord.consumedAt = new Date();
      }
      await otpRecord.save();
      return res.status(400).json({ error: 'Invalid OTP code' });
    }

    otpRecord.consumedAt = new Date();
    await otpRecord.save();

    let user = await User.findOne({ phone: normalizedPhone });

    if (!user) {
      user = await User.create({
        phone: normalizedPhone,
        firstName,
        lastName,
        email,
        roles: [role],
        primaryRole: role,
        preferredLanguage: preferredLanguage || 'en',
        isPhoneVerified: true,
        lastLoginAt: new Date()
      });
    } else {
      if (user.status === 'blocked') {
        return res.status(403).json({ error: 'User is blocked' });
      }

      if (!user.roles.includes(role)) {
        user.roles.push(role);
      }

      if (!user.primaryRole || !user.roles.includes(user.primaryRole)) {
        user.primaryRole = role;
      }

      if (firstName) user.firstName = firstName;
      if (lastName) user.lastName = lastName;
      if (email) user.email = email;
      if (preferredLanguage) user.preferredLanguage = preferredLanguage;

      user.isPhoneVerified = true;
      user.lastLoginAt = new Date();
      await user.save();
    }

    const { accessToken, refreshToken, refreshTokenExpiresAt } = await issueAuthTokens(user, req);

    return res.json({
      token: accessToken,
      accessToken,
      refreshToken,
      refreshTokenExpiresAt,
      user: publicUser(user)
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;
    return res.status(statusCode).json({ error: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).lean();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json(publicUser(user));
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.updateMe = async (req, res) => {
  try {
    const updates = {};
    const allowed = ['firstName', 'lastName', 'email', 'preferredLanguage', 'primaryRole'];

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (updates.primaryRole && !user.roles.includes(updates.primaryRole)) {
      return res.status(400).json({ error: 'primaryRole must be one of user roles' });
    }

    Object.assign(user, updates);
    await user.save();

    return res.json(publicUser(user));
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.switchRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.roles.includes(role)) {
      return res.status(400).json({ error: 'Role is not enabled on this account' });
    }

    user.primaryRole = role;
    await user.save();

    const { accessToken, refreshToken, refreshTokenExpiresAt } = await issueAuthTokens(user, req);

    return res.json({
      token: accessToken,
      accessToken,
      refreshToken,
      refreshTokenExpiresAt,
      user: publicUser(user)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.refreshSession = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'refreshToken is required' });
    }

    const tokenHash = hashToken(refreshToken);
    const storedToken = await RefreshToken.findOne({ tokenHash });

    if (!storedToken) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    if (storedToken.revokedAt) {
      return res.status(401).json({ error: 'Refresh token has been revoked' });
    }

    if (storedToken.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Refresh token expired' });
    }

    const user = await User.findById(storedToken.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ error: 'User not active' });
    }

    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashToken(newRefreshToken);
    const ttlDays = Math.max(1, Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30));
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);

    const replacement = await RefreshToken.create({
      userId: user._id,
      tokenHash: newTokenHash,
      expiresAt,
      createdByIp: getClientIp(req),
      lastUsedAt: new Date()
    });

    storedToken.revokedAt = new Date();
    storedToken.revocationReason = 'rotated';
    storedToken.replacedByTokenId = replacement._id;
    storedToken.lastUsedAt = new Date();
    await storedToken.save();

    const accessToken = issueAccessToken(user);

    return res.json({
      token: accessToken,
      accessToken,
      refreshToken: newRefreshToken,
      refreshTokenExpiresAt: expiresAt,
      user: publicUser(user)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.logoutSession = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'refreshToken is required' });
    }

    const tokenHash = hashToken(refreshToken);
    const storedToken = await RefreshToken.findOne({ tokenHash });
    if (storedToken && !storedToken.revokedAt) {
      storedToken.revokedAt = new Date();
      storedToken.revocationReason = 'logout';
      await storedToken.save();
    }

    return res.json({ message: 'Session logged out' });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.logoutAllSessions = async (req, res) => {
  try {
    const result = await RefreshToken.updateMany(
      {
        userId: req.user.userId,
        revokedAt: null
      },
      {
        $set: {
          revokedAt: new Date(),
          revocationReason: 'logout_all'
        }
      }
    );

    return res.json({
      message: 'All sessions logged out',
      revokedCount: result.modifiedCount || 0
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
