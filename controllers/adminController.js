const User = require('../models/User');
const Topic = require('../models/Topic');
const Material = require('../models/Material');
const Video = require('../models/Video');
const Test = require('../models/Test');

// GET /admin  — dashboard
exports.dashboard = async (req, res) => {
  try {
    const [userCount, topicCount, materialCount, videoCount, testCount, recentUsers] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Topic.countDocuments(),
      Material.countDocuments(),
      Video.countDocuments(),
      Test.countDocuments(),
      User.find({ role: 'student' }).sort({ createdAt: -1 }).limit(5).select('firstName lastName email createdAt')
    ]);
    res.render('pages/admin/dashboard', {
      title: 'Dashboard',
      layout: 'layouts/admin',
      stats: { userCount, topicCount, materialCount, videoCount, testCount },
      recentUsers
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/admin' });
  }
};

// GET /admin/topics
exports.topics = async (req, res) => {
  try {
    const topics = await Topic.find().sort({ order: 1, createdAt: 1 });
    res.render('pages/admin/topics', {
      title: 'Mavzular',
      layout: 'layouts/admin',
      topics
    });
  } catch (err) {
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/admin' });
  }
};

// GET /admin/topics/new
exports.showNewTopicPage = (req, res) => {
  res.render('pages/admin/topic-new', {
    title: 'Yangi mavzu qo\'shish',
    layout: 'layouts/admin'
  });
};

// GET /admin/topics/:id
exports.topicDetail = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) return res.status(404).render('pages/errors/404', { title: '404', layout: 'layouts/admin' });

    const [materials, videos, tests] = await Promise.all([
      Material.find({ topicId: topic._id }).sort({ createdAt: 1 }),
      Video.find({ topicId: topic._id }).sort({ createdAt: 1 }),
      Test.find({ topicId: topic._id }).sort({ createdAt: 1 })
    ]);

    res.render('pages/admin/topic-detail', {
      title: topic.title,
      layout: 'layouts/admin',
      topic,
      materials,
      videos,
      tests
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/admin' });
  }
};

// GET /admin/users
exports.users = async (req, res) => {
  try {
    const users = await User.find({ role: 'student' })
      .sort({ createdAt: -1 })
      .select('firstName lastName email lastLogin testResults completedTopics createdAt');
    const topicCount = await Topic.countDocuments();
    res.render('pages/admin/users', {
      title: 'Foydalanuvchilar',
      layout: 'layouts/admin',
      users,
      topicCount
    });
  } catch (err) {
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/admin' });
  }
};

// GET /api/admin/stats
exports.stats = async (req, res) => {
  try {
    const [userCount, topicCount, materialCount, videoCount, testCount] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Topic.countDocuments(),
      Material.countDocuments(),
      Video.countDocuments(),
      Test.countDocuments()
    ]);
    res.json({ userCount, topicCount, materialCount, videoCount, testCount });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// GET /api/admin/users
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'student' })
      .sort({ createdAt: -1 })
      .select('-passwordHash');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// GET /api/admin/users/:id/results
exports.getUserResults = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('firstName lastName email testResults')
      .populate('testResults.testId', 'title topicId');
    if (!user) return res.status(404).json({ error: 'Topilmadi' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};
