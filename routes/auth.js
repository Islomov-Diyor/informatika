const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const ctrl = require('../controllers/authController');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Juda ko\'p urinish. 15 daqiqadan so\'ng qayta urinib ko\'ring.',
  standardHeaders: true,
  legacyHeaders: false
});

// Pages
router.get('/login', ctrl.showLogin);
router.get('/register', ctrl.showRegister);

// API
router.post('/api/auth/register', [
  body('firstName').trim().notEmpty().withMessage('Ism kiritilishi shart'),
  body('lastName').trim().notEmpty().withMessage('Familiya kiritilishi shart'),
  body('email').isEmail().withMessage('To\'g\'ri email kiriting'),
  body('password').isLength({ min: 6 }).withMessage('Parol kamida 6 belgidan iborat bo\'lishi kerak')
], ctrl.register);

router.post('/api/auth/login', loginLimiter, [
  body('email').isEmail().withMessage('To\'g\'ri email kiriting'),
  body('password').notEmpty().withMessage('Parol kiritilishi shart')
], ctrl.login);

router.post('/api/auth/logout', auth, ctrl.logout);
router.get('/api/auth/me', auth, ctrl.me);

module.exports = router;
