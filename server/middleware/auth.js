const jwt = require('jsonwebtoken');

const JWT_SECRET =
  process.env.JWT_SECRET || 'subtrack_dev_fallback_secret_change_in_prod';

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      isDemo: Boolean(user.isDemo),
    },
    JWT_SECRET,
    { expiresIn: '14d' }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      isDemo: Boolean(decoded.isDemo),
    };
    return next();
  } catch {
    return res.status(401).json({ message: 'Session expired or invalid. Please log in again.' });
  }
}

module.exports = {
  signToken,
  requireAuth,
};
