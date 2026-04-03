const jwt = require('jsonwebtoken');

function parseApiKeys() {
  return (process.env.API_KEYS || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

function mapJwtUser(payload) {
  return {
    userId: payload.sub,
    phone: payload.phone,
    roles: Array.isArray(payload.roles) ? payload.roles : [],
    primaryRole: payload.primaryRole || null
  };
}

function getBearerToken(req) {
  const authHeader = req.header('authorization');
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(' ');
  if (!scheme || !token) return null;
  if (scheme.toLowerCase() !== 'bearer') return null;

  return token.trim();
}

function verifyJwt(token) {
  if (!process.env.JWT_SECRET) {
    const error = new Error('JWT auth misconfigured: missing JWT_SECRET');
    error.statusCode = 503;
    throw error;
  }

  return jwt.verify(token, process.env.JWT_SECRET);
}

function getUserFromToken(token) {
  const payload = verifyJwt(token);
  return mapJwtUser(payload);
}

function requireApiKey(req, res, next) {
  if (process.env.ENABLE_API_KEY_AUTH === 'false') return next();

  const configuredKeys = parseApiKeys();
  if (configuredKeys.length === 0) {
    return res.status(503).json({ message: 'API auth misconfigured: missing API_KEYS' });
  }

  const provided = req.header('x-api-key');
  if (!provided || !configuredKeys.includes(provided)) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  return next();
}

function requireUserAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ message: 'Missing bearer token' });
  }

  try {
    req.user = getUserFromToken(token);
    req.authType = 'user';
    return next();
  } catch (error) {
    const statusCode = error.statusCode || 401;
    return res.status(statusCode).json({ message: error.message || 'Invalid token' });
  }
}

function requireApiKeyOrUserAuth(req, res, next) {
  const token = getBearerToken(req);
  if (token) {
    try {
      req.user = getUserFromToken(token);
      req.authType = 'user';
      return next();
    } catch (error) {
      const statusCode = error.statusCode || 401;
      return res.status(statusCode).json({ message: error.message || 'Invalid token' });
    }
  }

  if (process.env.ENABLE_API_KEY_AUTH === 'false') {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const configuredKeys = parseApiKeys();
  if (configuredKeys.length === 0) {
    return res.status(503).json({ message: 'API auth misconfigured: missing API_KEYS' });
  }

  const provided = req.header('x-api-key');
  if (!provided || !configuredKeys.includes(provided)) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  req.authType = 'api_key';
  return next();
}

function requireRoles(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const hasRole = req.user.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    return next();
  };
}

function allowApiKeyOrRoles(allowedRoles = []) {
  return (req, res, next) => {
    if (req.authType === 'api_key') {
      return next();
    }

    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const hasRole = req.user.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    return next();
  };
}

module.exports = {
  requireApiKey,
  requireUserAuth,
  requireApiKeyOrUserAuth,
  requireRoles,
  allowApiKeyOrRoles,
  getUserFromToken
};
