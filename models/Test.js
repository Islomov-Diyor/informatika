const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  isCorrect: { type: Boolean, default: false }
}, { _id: false });

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  options: [optionSchema],
  points: { type: Number, default: 1 }
}, { _id: true });

const testSchema = new mongoose.Schema({
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic' },
  section: { type: String, trim: true, default: 'mavzular-modullar', index: true },
  title: { type: String, required: true, trim: true },
  questions: [questionSchema],
  timeLimit: { type: Number, default: 0 },
  passingScore: { type: Number, default: 60 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Test', testSchema);
