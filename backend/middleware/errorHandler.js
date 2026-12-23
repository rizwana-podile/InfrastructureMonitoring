const normalizeStatusCode = (raw) => {
  const code = Number(raw);
  return Number.isInteger(code) && code >= 400 && code <= 599 ? code : 500;
};

const errorHandler = (err, req, res, next) => {
  if (!err) return next();
  const safeErr = typeof err === 'object' ? err : { message: String(err) };
  if (process.env.NODE_ENV !== 'test') {
    console.error('[Error Middleware]:', safeErr);
  }

  if (safeErr instanceof SyntaxError && safeErr.status === 400 && 'body' in safeErr) {
    return res.status(400).json({ success: false, message: 'Malformed JSON request payload.' });
  }
  if (safeErr.name === 'CastError') {
    return res.status(404).json({ success: false, message: `Resource not found with ID: ${safeErr.value}` });
  }
  if (safeErr.code === 11000) {
    const field = Object.keys(safeErr.keyValue || {})[0] || 'field';
    return res.status(400).json({ success: false, message: `Duplicate value entered for ${field}. Please use another value.` });
  }
  if (safeErr.name === 'ValidationError') {
    const message = Object.values(safeErr.errors || {}).map((val) => val && val.message).filter(Boolean).join(', ') || 'Validation failed.';
    return res.status(400).json({ success: false, message });
  }
  if (safeErr.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid authentication token' });
  }
  if (safeErr.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Authentication token expired' });
  }

  const statusCode = normalizeStatusCode(safeErr.statusCode || safeErr.status);
  const message = statusCode >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal Server Error'
    : (safeErr.message || 'Internal Server Error');

  return res.status(statusCode).json({ success: false, message });
};

module.exports = errorHandler;
module.exports.normalizeStatusCode = normalizeStatusCode;
