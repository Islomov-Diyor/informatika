const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/materialController');

router.get('/api/topics/:id/materials', auth, ctrl.getByTopic);
router.post('/api/topics/:id/materials', adminAuth, upload.single('file'), [
  body('title').trim().notEmpty().withMessage('Material nomi kiritilishi shart')
], ctrl.upload);
router.delete('/api/materials/:id', adminAuth, ctrl.remove);
router.get('/api/materials/:id/view', auth, ctrl.view);
router.get('/api/materials/:id/download', auth, ctrl.download);

module.exports = router;
