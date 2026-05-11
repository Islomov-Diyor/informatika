const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const ctrl = require('../controllers/testController');

// Student views
router.get('/topics/:id/test/:testId', auth, ctrl.showTestPage);

// API
router.get('/api/topics/:id/tests', auth, ctrl.getByTopic);
router.get('/api/tests/:id', auth, ctrl.getOne);
router.post('/api/tests/:id/submit', auth, ctrl.submit);
router.get('/api/tests/:id/results', auth, ctrl.results);

// Admin API + view
router.get('/admin/topics/:id/test/create', adminAuth, ctrl.showCreatePage);
router.post('/api/topics/:id/tests', adminAuth, [
  body('title').trim().notEmpty().withMessage('Test nomi kiritilishi shart')
], ctrl.create);
router.put('/api/tests/:id', adminAuth, ctrl.update);
router.delete('/api/tests/:id', adminAuth, ctrl.remove);

module.exports = router;
