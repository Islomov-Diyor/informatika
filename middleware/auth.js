const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) {
    req.flash('error', 'Tizimga kirish talab etiladi');
    return res.redirect('/login');
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.userId, role: decoded.role };
    next();
  } catch (err) {
    res.clearCookie('token');
    req.flash('error', 'Sessiya muddati tugadi, qayta kiring');
    return res.redirect('/login');
  }
};

module.exports = auth;
