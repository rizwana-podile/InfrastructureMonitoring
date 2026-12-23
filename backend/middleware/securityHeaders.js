const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
};

const getAllowedOrigins = (envValue = process.env.CORS_ORIGINS, nodeEnv = process.env.NODE_ENV) => {
  if (!envValue || typeof envValue !== 'string' || !envValue.trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  const origins = envValue.split(',').map((o) => o.trim()).filter(Boolean);
  return nodeEnv === 'production' ? origins.filter((o) => o !== '*') : origins;
};

const buildCorsOptions = (envValue = process.env.CORS_ORIGINS, nodeEnv = process.env.NODE_ENV) => {
  const allowed = getAllowedOrigins(envValue, nodeEnv);
  return {
    origin: (origin, callback) => {
      if (!origin || allowed.includes('*') || allowed.includes(origin)) return callback(null, true);
      const err = new Error(`Origin ${origin} not allowed by CORS policy`);
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true
  };
};

module.exports = { securityHeaders, getAllowedOrigins, buildCorsOptions };
