const { validationResult } = require('express-validator');
const Topic = require('../models/Topic');
const Material = require('../models/Material');
const Video = require('../models/Video');
const Test = require('../models/Test');
const User = require('../models/User');

// GET /api/topics
exports.getAll = async (req, res) => {
  try {
    const topics = await Topic.find({ isPublished: true }).sort({ order: 1, createdAt: 1 });
    res.json(topics);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// GET /api/topics/:id
exports.getOne = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) return res.status(404).json({ error: 'Mavzu topilmadi' });
    res.json(topic);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// POST /api/topics
exports.create = async (req, res) => {
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (isAjax) return res.status(400).json({ error: errors.array()[0].msg });
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/topics');
  }
  try {
    const topic = await Topic.create(req.body);
    if (isAjax) return res.json({ ok: true, _id: topic._id });
    req.flash('success', 'Mavzu muvaffaqiyatli qo\'shildi');
    res.redirect('/admin/topics');
  } catch (err) {
    console.error(err);
    if (isAjax) return res.status(500).json({ error: 'Server xatosi' });
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('/admin/topics');
  }
};

// PUT /api/topics/:id
exports.update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/topics');
  }
  try {
    await Topic.findByIdAndUpdate(req.params.id, req.body);
    req.flash('success', 'Mavzu yangilandi');
    res.redirect('/admin/topics');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('/admin/topics');
  }
};

// DELETE /api/topics/:id
exports.remove = async (req, res) => {
  try {
    await Topic.findByIdAndDelete(req.params.id);
    await Material.deleteMany({ topicId: req.params.id });
    await Video.deleteMany({ topicId: req.params.id });
    await Test.deleteMany({ topicId: req.params.id });
    req.flash('success', 'Mavzu o\'chirildi');
    res.redirect('/admin/topics');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('/admin/topics');
  }
};

// POST /api/topics/:id/complete  (AJAX — mavzu ko'rilgan deb belgilash)
exports.markComplete = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const topicId = req.params.id;
    if (!user.completedTopics.some(t => t.toString() === topicId)) {
      user.completedTopics.push(topicId);
      await user.save();
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// ---- View renderers ----

exports.showTopicsPage = async (req, res) => {
  try {
    const topics = await Topic.find({ isPublished: true }).sort({ order: 1, createdAt: 1 });
    let completedTopics = [];
    if (req.user) {
      const user = await User.findById(req.user.id).select('completedTopics');
      completedTopics = user.completedTopics.map(t => t.toString());
    }
    res.render('pages/topics/index', {
      title: 'Mavzular',
      layout: 'layouts/main',
      topics,
      completedTopics
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/main' });
  }
};

exports.showTopicDetail = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) return res.status(404).render('pages/errors/404', { title: '404', layout: 'layouts/main' });

    const [materials, videos, tests] = await Promise.all([
      Material.find({ topicId: topic._id }).sort({ createdAt: 1 }),
      Video.find({ topicId: topic._id }).sort({ createdAt: 1 }),
      Test.find({ topicId: topic._id }).select('title timeLimit passingScore questions').sort({ createdAt: 1 })
    ]);

    res.render('pages/topics/show', {
      title: topic.title,
      layout: 'layouts/main',
      topic,
      materials,
      videos,
      tests
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/main' });
  }
};
