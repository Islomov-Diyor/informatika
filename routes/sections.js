const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/sectionController');
const testCtrl = require('../controllers/testController');

router.get('/sections', auth, ctrl.list);
router.get('/sections/:slug', auth, ctrl.show);
router.get('/sections/:slug/test/:testId', auth, testCtrl.showTestPage);

router.get('/admin/sections', adminAuth, ctrl.adminIndex);
router.get('/admin/sections/:slug', adminAuth, ctrl.adminShow);
router.post('/api/sections/:slug/materials', adminAuth, upload.single('file'), [
  body('title').trim().notEmpty().withMessage('Material nomi kiritilishi shart')
], ctrl.uploadMaterial);
router.post('/api/sections/:slug/videos', adminAuth, [
  body('title').trim().notEmpty().withMessage('Video nomi kiritilishi shart'),
  body('youtubeUrl').notEmpty().withMessage('YouTube URL kiritilishi shart')
], ctrl.createVideo);
router.get('/admin/sections/:slug/test/create', adminAuth, ctrl.showCreateTest);
router.post('/api/sections/:slug/tests', adminAuth, [
  body('title').trim().notEmpty().withMessage('Test nomi kiritilishi shart')
], testCtrl.create);

module.exports = router;
