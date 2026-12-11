const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { requireAuth, signToken } = require('../middleware/auth');
const { ensureDemoUser, seedDatabaseForUser } = require('../seed');

const router = express.Router();

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return res.status(400).json({ message: formatted[0].message, errors: formatted });
  }
  return next();
}

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Full name must be between 2 and 80 characters'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 6, max: 72 })
      .withMessage('Password must be at least 6 characters'),
    body('college')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('College name cannot exceed 100 characters'),
    body('monthlyBudgetCap')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Monthly budget cap cannot be negative')
      .toFloat(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const existing = await User.findOne({ email: req.body.email.toLowerCase() });
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(req.body.password, 10);
      const user = await User.create({
        name: req.body.name,
        email: req.body.email.toLowerCase(),
        passwordHash,
        college: req.body.college || '',
        monthlyBudgetCap:
          req.body.monthlyBudgetCap !== undefined ? req.body.monthlyBudgetCap : 2500,
        isDemo: false,
      });

      const token = signToken(user);
      return res.status(201).json({
        token,
        user: user.toSafeJSON(),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const user = await User.findOne({ email: req.body.email.toLowerCase() });
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const matches = await bcrypt.compare(req.body.password, user.passwordHash);
      if (!matches) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const token = signToken(user);
      return res.json({
        token,
        user: user.toSafeJSON(),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/auth/demo — Instant 1-click access to seeded student workspace
router.post('/demo', async (req, res, next) => {
  try {
    const demoUser = await ensureDemoUser();
    const count = await Subscription.countDocuments({ user: demoUser._id });
    if (count === 0) {
      await seedDatabaseForUser(demoUser._id, { reset: false });
    }
    const token = signToken(demoUser);
    return res.json({
      token,
      user: demoUser.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Account not found' });
    }
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/auth/preferences
router.put(
  '/preferences',
  requireAuth,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('college')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('College name cannot exceed 100 characters'),
    body('monthlyBudgetCap')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Monthly budget cap cannot be negative')
      .toFloat(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.name !== undefined) updates.name = req.body.name;
      if (req.body.college !== undefined) updates.college = req.body.college;
      if (req.body.monthlyBudgetCap !== undefined) {
        updates.monthlyBudgetCap = req.body.monthlyBudgetCap;
      }

      const user = await User.findByIdAndUpdate(
        req.user.id,
        { $set: updates },
        { new: true, runValidators: true }
      );

      if (!user) {
        return res.status(404).json({ message: 'Account not found' });
      }
      return res.json({ user: user.toSafeJSON() });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
