const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
    },
    college: {
      type: String,
      trim: true,
      default: '',
      maxlength: [100, 'College name cannot exceed 100 characters'],
    },
    monthlyBudgetCap: {
      type: Number,
      default: 2500,
      min: [0, 'Budget cap cannot be negative'],
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    college: this.college || '',
    monthlyBudgetCap: this.monthlyBudgetCap ?? 2500,
    isDemo: Boolean(this.isDemo),
  };
};

module.exports = mongoose.model('User', userSchema);
