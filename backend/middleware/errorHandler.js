const errorHandler = (err, req, res, next) => {
  if (!err) return next();
  if (process.env.NODE_ENV !== 'test') {
    console.error('[Error Middleware]:', err);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ success: false, message: 'Malformed JSON request payload.' });
  }
  if (err.name === 'CastError') {
    return res.status(404).json({ success: false, message: `Resource not found with ID: ${err.value}` });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(400).json({ success: false, message: `Duplicate value entered for ${field}. Please use another value.` });
  }
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors || {}).map((val) => val.message).join(', ') || 'Validation failed.';
    return res.status(400).json({ success: false, message });
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid authentication token' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Authentication token expired' });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = statusCode >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal Server Error'
    : (err.message || 'Internal Server Error');

  return res.status(statusCode).json({ success: false, message });
};

module.exports = errorHandler;
