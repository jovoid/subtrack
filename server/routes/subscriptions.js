const express = require('express');
const mongoose = require('mongoose');
const { body, param, validationResult } = require('express-validator');
const Subscription = require('../models/Subscription');
const {
  CATEGORIES,
  BILLING_CYCLES,
  USAGE_FREQUENCIES,
  STATUSES,
} = require('../models/Subscription');
const { requireAuth } = require('../middleware/auth');
const { seedDatabaseForUser } = require('../seed');

const router = express.Router();

// All subscription routes are scoped to the authenticated user
router.use(requireAuth);

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return res.status(400).json({
      message: formatted[0].message,
      errors: formatted,
    });
  }
  return next();
}

const createValidationRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Subscription name is required')
    .isLength({ max: 100 })
    .withMessage('Subscription name cannot exceed 100 characters'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 1 })
    .withMessage('Amount must be a number of at least ₹1')
    .toFloat(),
  body('billingCycle')
    .optional()
    .isIn(BILLING_CYCLES)
    .withMessage('Billing cycle must be Monthly or Yearly'),
  body('nextRenewalDate')
    .notEmpty()
    .withMessage('Next renewal date is required')
    .isISO8601()
    .withMessage('Next renewal date must be a valid date')
    .toDate(),
  body('usageFrequency')
    .optional()
    .isIn(USAGE_FREQUENCIES)
    .withMessage('Usage frequency must be Daily, Weekly, Rarely, or Unused'),
  body('paymentMethod')
    .optional()
    .trim()
    .isLength({ max: 60 })
    .withMessage('Payment method cannot exceed 60 characters'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage('Status must be Active, Paused, or Cancelled'),
  body('isShared').optional().isBoolean().toBoolean(),
  body('splitCount')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Split count must be between 1 and 10')
    .toInt(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters'),
];

const updateValidationRules = [
  param('id').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid subscription ID format');
    }
    return true;
  }),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Subscription name cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Subscription name cannot exceed 100 characters'),
  body('category')
    .optional()
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('amount')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Amount must be a number of at least ₹1')
    .toFloat(),
  body('billingCycle')
    .optional()
    .isIn(BILLING_CYCLES)
    .withMessage('Billing cycle must be Monthly or Yearly'),
  body('nextRenewalDate')
    .optional()
    .isISO8601()
    .withMessage('Next renewal date must be a valid date')
    .toDate(),
  body('usageFrequency')
    .optional()
    .isIn(USAGE_FREQUENCIES)
    .withMessage('Usage frequency must be Daily, Weekly, Rarely, or Unused'),
  body('paymentMethod')
    .optional()
    .trim()
    .isLength({ max: 60 })
    .withMessage('Payment method cannot exceed 60 characters'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage('Status must be Active, Paused, or Cancelled'),
  body('isShared').optional().isBoolean().toBoolean(),
  body('splitCount')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Split count must be between 1 and 10')
    .toInt(),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters'),
];

const idParamValidation = [
  param('id').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid subscription ID format');
    }
    return true;
  }),
];

// GET /api/subscriptions?category=&status=
router.get('/', async (req, res, next) => {
  try {
    const filter = { user: req.user.id };
    const { category, status } = req.query;

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (status && status !== 'All') {
      filter.status = status;
    }

    const subscriptions = await Subscription.find(filter).sort({
      nextRenewalDate: 1,
      createdAt: -1,
    });
    return res.json(subscriptions);
  } catch (err) {
    return next(err);
  }
});

// POST /api/subscriptions
router.post('/', createValidationRules, handleValidationErrors, async (req, res, next) => {
  try {
    const isShared = Boolean(req.body.isShared);
    const splitCount = isShared ? Math.max(2, Number(req.body.splitCount) || 2) : 1;

    const payload = {
      user: req.user.id,
      name: req.body.name,
      category: req.body.category,
      amount: req.body.amount,
      billingCycle: req.body.billingCycle || 'Monthly',
      nextRenewalDate: req.body.nextRenewalDate,
      usageFrequency: req.body.usageFrequency || 'Weekly',
      paymentMethod: req.body.paymentMethod || 'UPI AutoPay',
      status: req.body.status || 'Active',
      isShared,
      splitCount,
      notes: req.body.notes || '',
    };

    const subscription = await Subscription.create(payload);
    return res.status(201).json(subscription);
  } catch (err) {
    return next(err);
  }
});

// POST /api/subscriptions/seed
router.post('/seed', async (req, res, next) => {
  try {
    const subscriptions = await seedDatabaseForUser(req.user.id, { reset: true });
    return res.status(200).json({
      message: 'Demo subscriptions loaded successfully',
      count: subscriptions.length,
      subscriptions,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/subscriptions/:id/mark-paid — Advance nextRenewalDate by 1 cycle
router.post('/:id/mark-paid', idParamValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, user: req.user.id });
    if (!sub) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    const current = new Date(sub.nextRenewalDate);
    const nextDate = new Date(
      Date.UTC(
        current.getUTCFullYear() + (sub.billingCycle === 'Yearly' ? 1 : 0),
        current.getUTCMonth() + (sub.billingCycle === 'Monthly' ? 1 : 0),
        current.getUTCDate()
      )
    );

    sub.nextRenewalDate = nextDate;
    sub.lastPaidDate = new Date();
    await sub.save();

    return res.json(sub);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/subscriptions/:id
router.put('/:id', updateValidationRules, handleValidationErrors, async (req, res, next) => {
  try {
    const allowedFields = [
      'name',
      'category',
      'amount',
      'billingCycle',
      'nextRenewalDate',
      'usageFrequency',
      'paymentMethod',
      'status',
      'isShared',
      'splitCount',
      'notes',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.isShared === false) {
      updates.splitCount = 1;
    } else if (updates.isShared === true && (!updates.splitCount || updates.splitCount < 2)) {
      updates.splitCount = 2;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields provided for update' });
    }

    const updated = await Subscription.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/subscriptions/:id
router.delete('/:id', idParamValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const deleted = await Subscription.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!deleted) {
      return res.status(404).json({ message: 'Subscription not found' });
    }
    return res.json({ message: 'Subscription deleted successfully', id: req.params.id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
