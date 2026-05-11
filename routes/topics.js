const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const ctrl = require('../controllers/topicController');

// Student views
router.get('/topics', auth, ctrl.showTopicsPage);
router.get('/topics/:id', auth, ctrl.showTopicDetail);

// API
router.get('/api/topics', ctrl.getAll);
router.get('/api/topics/:id', ctrl.getOne);
router.post('/api/topics/:id/complete', auth, ctrl.markComplete);

// Admin API
router.post('/api/topics', adminAuth, [
  body('title').trim().notEmpty().withMessage('Mavzu nomi kiritilishi shart')
], ctrl.create);
router.put('/api/topics/:id', adminAuth, [
  body('title').trim().notEmpty().withMessage('Mavzu nomi kiritilishi shart')
], ctrl.update);
router.delete('/api/topics/:id', adminAuth, ctrl.remove);

module.exports = router;
