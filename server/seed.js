const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Subscription = require('./models/Subscription');

const DEMO_EMAIL = 'demo@subtrack.app';

function daysFromNow(days) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days)
  );
}

function getDemoSubscriptions(userId) {
  return [
    {
      user: userId,
      name: 'Spotify Student',
      category: 'Music & Audio',
      amount: 59,
      billingCycle: 'Monthly',
      nextRenewalDate: daysFromNow(2),
      usageFrequency: 'Daily',
      paymentMethod: 'UPI AutoPay',
      status: 'Active',
      isShared: false,
      splitCount: 1,
      notes: 'Student plan verified via college ID',
    },
    {
      user: userId,
      name: 'YouTube Premium',
      category: 'Entertainment',
      amount: 89,
      billingCycle: 'Monthly',
      nextRenewalDate: daysFromNow(5),
      usageFrequency: 'Weekly',
      paymentMethod: 'UPI AutoPay',
      status: 'Active',
      isShared: false,
      splitCount: 1,
      notes: 'Ad-free lectures and background study playlists',
    },
    {
      user: userId,
      name: 'Google One 100GB',
      category: 'Cloud & Storage',
      amount: 130,
      billingCycle: 'Monthly',
      nextRenewalDate: daysFromNow(6),
      usageFrequency: 'Daily',
      paymentMethod: 'Debit Card',
      status: 'Active',
      isShared: false,
      splitCount: 1,
      notes: 'Cloud backup for notes, lab files, and photos',
    },
    {
      user: userId,
      name: 'Hostel Wi-Fi (ACT Fibernet)',
      category: 'Utilities',
      amount: 999,
      billingCycle: 'Monthly',
      nextRenewalDate: daysFromNow(9),
      usageFrequency: 'Daily',
      paymentMethod: 'UPI AutoPay',
      status: 'Active',
      isShared: true,
      splitCount: 3,
      notes: 'Split 3 ways with roommates in Room 304',
    },
    {
      user: userId,
      name: 'Netflix Mobile',
      category: 'Entertainment',
      amount: 149,
      billingCycle: 'Monthly',
      nextRenewalDate: daysFromNow(12),
      usageFrequency: 'Unused',
      paymentMethod: 'UPI AutoPay',
      status: 'Active',
      isShared: false,
      splitCount: 1,
      notes: 'Haven’t opened since semester exams started',
    },
    {
      user: userId,
      name: 'ChatGPT Plus',
      category: 'Education & Dev',
      amount: 1650,
      billingCycle: 'Monthly',
      nextRenewalDate: daysFromNow(18),
      usageFrequency: 'Daily',
      paymentMethod: 'Credit Card',
      status: 'Active',
      isShared: true,
      splitCount: 2,
      notes: 'Shared 2 ways with final-year project partner',
    },
    {
      user: userId,
      name: 'Amazon Prime',
      category: 'Entertainment',
      amount: 1499,
      billingCycle: 'Yearly',
      nextRenewalDate: daysFromNow(25),
      usageFrequency: 'Rarely',
      paymentMethod: 'UPI AutoPay',
      status: 'Active',
      isShared: false,
      splitCount: 1,
      notes: 'Annual plan — rarely used outside occasional deliveries',
    },
  ];
}

async function ensureDemoUser() {
  let demoUser = await User.findOne({ email: DEMO_EMAIL });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash('SubTrackDemo2026!', 10);
    demoUser = await User.create({
      name: 'Aarav Sharma',
      email: DEMO_EMAIL,
      passwordHash,
      college: 'Atria Institute of Technology',
      monthlyBudgetCap: 2500,
      isDemo: true,
    });
  }
  return demoUser;
}

async function seedDatabaseForUser(userId, { reset = false } = {}) {
  if (reset) {
    await Subscription.deleteMany({ user: userId });
  }
  const items = getDemoSubscriptions(userId);
  return Subscription.insertMany(items);
}

async function seedIfEmpty() {
  const demoUser = await ensureDemoUser();
  const count = await Subscription.countDocuments({ user: demoUser._id });
  if (count === 0) {
    const inserted = await seedDatabaseForUser(demoUser._id, { reset: false });
    console.log(`[Seed] Inserted ${inserted.length} demo subscriptions for ${DEMO_EMAIL}.`);
    return inserted;
  }
  return [];
}

module.exports = {
  DEMO_EMAIL,
  ensureDemoUser,
  getDemoSubscriptions,
  seedDatabaseForUser,
  seedIfEmpty,
};
