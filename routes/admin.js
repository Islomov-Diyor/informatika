const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');
const ctrl = require('../controllers/adminController');

// Views
router.get('/admin', adminAuth, ctrl.dashboard);
router.get('/admin/topics', adminAuth, ctrl.topics);
router.get('/admin/topics/new', adminAuth, ctrl.showNewTopicPage);
router.get('/admin/topics/:id', adminAuth, ctrl.topicDetail);
router.get('/admin/users', adminAuth, ctrl.users);

// API
router.get('/api/admin/stats', adminAuth, ctrl.stats);
router.get('/api/admin/users', adminAuth, ctrl.getUsers);
router.get('/api/admin/users/:id/results', adminAuth, ctrl.getUserResults);

module.exports = router;
