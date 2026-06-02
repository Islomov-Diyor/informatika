const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic' },
  section: { type: String, trim: true, default: 'mavzular-modullar', index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  youtubeUrl: { type: String, required: true },
  youtubeId: { type: String, required: true },
  duration: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Video', videoSchema);
