const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 kun
};

exports.showLogin = (req, res) => {
  if (req.cookies && req.cookies.token) {
    try {
      const decoded = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
      return res.redirect(decoded.role === 'admin' ? '/admin' : '/topics');
    } catch (_) {}
  }
  res.render('pages/login', { title: 'Kirish', layout: 'layouts/main' });
};

exports.showRegister = (req, res) => {
  if (req.cookies && req.cookies.token) return res.redirect('/topics');
  res.render('pages/register', { title: "Ro'yxatdan o'tish", layout: 'layouts/main' });
};

exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/register');
  }
  const { firstName, lastName, email, password } = req.body;
  try {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      req.flash('error', 'Bu email allaqachon ro\'yxatdan o\'tgan');
      return res.redirect('/register');
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ firstName, lastName, email: email.toLowerCase(), passwordHash });
    const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, COOKIE_OPTIONS);
    req.flash('success', `Xush kelibsiz, ${user.firstName}!`);
    res.redirect('/topics');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi, qayta urinib ko\'ring');
    res.redirect('/register');
  }
};

exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/login');
  }
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      req.flash('error', 'Email yoki parol noto\'g\'ri');
      return res.redirect('/login');
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      req.flash('error', 'Email yoki parol noto\'g\'ri');
      return res.redirect('/login');
    }
    user.lastLogin = new Date();
    await user.save();
    const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, COOKIE_OPTIONS);
    req.flash('success', `Xush kelibsiz, ${user.firstName}!`);
    res.redirect(user.role === 'admin' ? '/admin' : '/topics');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('/login');
  }
};

exports.logout = (req, res) => {
  res.clearCookie('token');
  req.flash('success', 'Tizimdan chiqdingiz');
  res.redirect('/');
};

exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'Topilmadi' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};
