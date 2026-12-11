const mongoose = require('mongoose');

const CATEGORIES = [
  'Entertainment',
  'Education & Dev',
  'Cloud & Storage',
  'Music & Audio',
  'Utilities',
  'Other',
];

const BILLING_CYCLES = ['Monthly', 'Yearly'];
const USAGE_FREQUENCIES = ['Daily', 'Weekly', 'Rarely', 'Unused'];
const STATUSES = ['Active', 'Paused', 'Cancelled'];

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      minlength: [1, 'Subscription name cannot be empty'],
      maxlength: [100, 'Subscription name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: 'Category must be one of: ' + CATEGORIES.join(', '),
      },
      required: [true, 'Category is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [1, 'Amount must be at least ₹1'],
    },
    billingCycle: {
      type: String,
      enum: {
        values: BILLING_CYCLES,
        message: 'Billing cycle must be Monthly or Yearly',
      },
      default: 'Monthly',
    },
    nextRenewalDate: {
      type: Date,
      required: [true, 'Next renewal date is required'],
    },
    usageFrequency: {
      type: String,
      enum: {
        values: USAGE_FREQUENCIES,
        message: 'Usage frequency must be Daily, Weekly, Rarely, or Unused',
      },
      default: 'Weekly',
    },
    paymentMethod: {
      type: String,
      default: 'UPI AutoPay',
      trim: true,
      maxlength: [60, 'Payment method cannot exceed 60 characters'],
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Status must be Active, Paused, or Cancelled',
      },
      default: 'Active',
    },
    isShared: {
      type: Boolean,
      default: false,
    },
    splitCount: {
      type: Number,
      default: 1,
      min: [1, 'Split count must be at least 1'],
      max: [10, 'Split count cannot exceed 10'],
    },
    lastPaidDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Notes cannot exceed 300 characters'],
    },
  },
  {
    timestamps: true,
  }
);

const Subscription = mongoose.model('Subscription', subscriptionSchema);

module.exports = Subscription;
module.exports.CATEGORIES = CATEGORIES;
module.exports.BILLING_CYCLES = BILLING_CYCLES;
module.exports.USAGE_FREQUENCIES = USAGE_FREQUENCIES;
module.exports.STATUSES = STATUSES;
