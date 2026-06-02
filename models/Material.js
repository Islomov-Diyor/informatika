const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic' },
  section: { type: String, trim: true, default: 'mavzular-modullar', index: true },
  type: { type: String, enum: ['lecture', 'lab', 'syllabus', 'other'], default: 'other' },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  fileUrl: { type: String, required: true },
  fileName: { type: String },
  fileType: { type: String, enum: ['pdf', 'docx', 'doc'] },
  fileSize: { type: Number, default: 0 },
  storage: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
  storageId: { type: String },
  downloadCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Material', materialSchema);
