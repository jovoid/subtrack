require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const subscriptionRoutes = require('./routes/subscriptions');
const User = require('./models/User');
const Subscription = require('./models/Subscription');
const { seedIfEmpty } = require('./seed');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/subtrack';

// Support comma-separated CLIENT_URL origins plus local dev origins
const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const allowedOrigins = [
  ...configuredOrigins,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(express.json());

// CORS for /api routes (allows same-origin Render host + configured origins)
app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  const host = req.headers.host;

  if (!origin) return next();

  const isSameHost =
    host && (origin === `https://${host}` || origin === `http://${host}`);

  if (
    isSameHost ||
    allowedOrigins.includes(origin) ||
    allowedOrigins.includes('*')
  ) {
    return cors({ origin: true, credentials: true })(req, res, next);
  }

  return res.status(403).json({ message: `CORS policy blocked origin: ${origin}` });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  if (!isConnected) {
    return res.status(503).json({ status: 'error', db: 'disconnected' });
  }
  return res.status(200).json({ status: 'ok', db: 'connected' });
});

// Public aggregate stats for landing page
app.get('/api/stats/public', async (req, res, next) => {
  try {
    const [totalUsers, trackedPlans] = await Promise.all([
      User.countDocuments(),
      Subscription.countDocuments({ status: 'Active' }),
    ]);
    return res.json({ totalUsers, trackedPlans });
  } catch (err) {
    return next(err);
  }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

// 404 handler for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Serve built React frontend whenever client/dist exists
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  console.log(`[Static] Serving frontend from ${clientDistPath}`);
  app.use(express.static(clientDistPath));

  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  console.warn(`[Static] client/dist not found at ${clientDistPath}`);
}

// Global error handler
app.use((err, req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages[0] || 'Validation failed', errors: messages });
  }
  console.error('[Server Error]', err);
  return res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

let memoryServer = null;

async function connectDatabase() {
  const isLocalUri =
    MONGO_URI.includes('127.0.0.1') || MONGO_URI.includes('localhost');

  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: isLocalUri ? 3000 : 10000,
    });
    console.log(`[DB] Connected to MongoDB (${isLocalUri ? 'local' : 'remote'})`);
  } catch (err) {
    if (!isLocalUri || process.env.NODE_ENV === 'production') {
      throw err;
    }

    console.warn(
      `[DB] Local MongoDB unavailable (${err.message}). Starting embedded MongoDB memory server...`
    );
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
    });
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log('[DB] Connected to embedded MongoDB instance');
  }
}

async function startServer() {
  try {
    await connectDatabase();
    await seedIfEmpty();

    const server = app.listen(PORT, () => {
      console.log(`[Server] SubTrack API running on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      console.log('\n[Server] Shutting down gracefully...');
      server.close(async () => {
        await mongoose.disconnect();
        if (memoryServer) {
          await memoryServer.stop();
        }
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[Startup Failed]', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, connectDatabase };