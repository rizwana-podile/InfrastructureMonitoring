const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LEN = 100;
const MAX_EMAIL_LEN = 254;
const MAX_PASSWORD_LEN = 128;

const validateRegister = (req, res, next) => {
  const { name, email, password } = (req && req.body) || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > MAX_NAME_LEN) {
    return res.status(400).json({ success: false, message: 'Name must be between 2 and 100 characters' });
  }
  if (!email || typeof email !== 'string' || email.trim().length > MAX_EMAIL_LEN || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }
  if (!password || typeof password !== 'string' || !password.trim() || password.length < 6 || password.length > MAX_PASSWORD_LEN) {
    return res.status(400).json({ success: false, message: 'Password must be between 6 and 128 characters' });
  }
  return next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = (req && req.body) || {};
  if (!email || typeof email !== 'string' || email.trim().length > MAX_EMAIL_LEN || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }
  if (!password || typeof password !== 'string' || !password.length || password.length > MAX_PASSWORD_LEN) {
    return res.status(400).json({ success: false, message: 'Password is required' });
  }
  return next();
};

module.exports = { validateRegister, validateLogin };
