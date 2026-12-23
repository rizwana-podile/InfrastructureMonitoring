const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 35, pruneInterval = 100 } = {}) => {
  const safeWindowMs = Number.isFinite(windowMs) && windowMs > 0 ? windowMs : 15 * 60 * 1000;
  const safeMax = Number.isInteger(max) && max >= 1 ? max : 35;
  const safePrune = Number.isInteger(pruneInterval) && pruneInterval >= 1 ? pruneInterval : 100;
  const hits = new Map();
  let calls = 0;

  const pruneExpired = (now) => {
    for (const [k, stamps] of hits.entries()) {
      const active = stamps.filter((ts) => now - ts < safeWindowMs);
      if (active.length === 0) hits.delete(k);
      else hits.set(k, active);
    }
  };

  const limiter = (req, res, next) => {
    const key = (req && req.ip) || (req && req.socket && req.socket.remoteAddress) || 'unknown';
    const now = Date.now();
    calls += 1;
    if (calls % safePrune === 0) pruneExpired(now);

    const recent = (hits.get(key) || []).filter((ts) => now - ts < safeWindowMs);
    res.setHeader('X-RateLimit-Limit', String(safeMax));
    if (recent.length >= safeMax) {
      hits.set(key, recent);
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((recent[0] + safeWindowMs - now) / 1000))));
      return res.status(429).json({ success: false, message: 'Too many authentication attempts. Try again later.' });
    }
    recent.push(now);
    hits.set(key, recent);
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, safeMax - recent.length)));
    return next();
  };

  limiter.getTrackedKeyCount = () => hits.size;
  limiter.pruneExpired = () => pruneExpired(Date.now());
  return limiter;
};

module.exports = { createRateLimiter };
