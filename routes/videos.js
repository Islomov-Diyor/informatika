const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const ctrl = require('../controllers/videoController');

router.get('/api/topics/:id/videos', auth, ctrl.getByTopic);
router.post('/api/topics/:id/videos', adminAuth, [
  body('title').trim().notEmpty().withMessage('Video nomi kiritilishi shart'),
  body('youtubeUrl').notEmpty().withMessage('YouTube URL kiritilishi shart')
], ctrl.create);
router.delete('/api/videos/:id', adminAuth, ctrl.remove);

module.exports = router;
