const jwt = require('jsonwebtoken');

const adminAuth = (req, res, next) => {
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const token = req.cookies && req.cookies.token;
  if (!token) {
    if (isAjax) return res.status(401).json({ error: 'Kirish talab etiladi' });
    req.flash('error', 'Admin paneliga kirish talab etiladi');
    return res.redirect('/login');
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      if (isAjax) return res.status(403).json({ error: 'Ruxsat yo\'q' });
      req.flash('error', 'Ruxsat yo\'q');
      return res.redirect('/topics');
    }
    req.user = { id: decoded.userId, role: decoded.role };
    next();
  } catch (err) {
    res.clearCookie('token');
    if (isAjax) return res.status(401).json({ error: 'Sessiya muddati tugadi, qayta kiring' });
    req.flash('error', 'Sessiya muddati tugadi, qayta kiring');
    return res.redirect('/login');
  }
};

module.exports = adminAuth;
