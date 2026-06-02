const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { cloudinaryEnabled } = require('../utils/fileStorage');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../public/uploads/materials'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, uuidv4() + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['.pdf', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Faqat PDF, DOC, DOCX fayllari ruxsat etilgan'), false);
  }
};

const upload = multer({
  storage: cloudinaryEnabled() ? multer.memoryStorage() : storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

module.exports = upload;
