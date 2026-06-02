require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const flash = require('connect-flash');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const methodOverride = require('method-override');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');

// Uploads papkasini yaratish (yo'q bo'lsa)
const uploadsDir = path.join(__dirname, 'public/uploads/materials');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('Uploads papkasi yaratildi:', uploadsDir);
}

const expressLayouts = require('express-ejs-layouts');
const connectDB = require('./config/db');
const User = require('./models/User');
const Topic = require('./models/Topic');
const { sections } = require('./config/sections');

const app = express();

// DB
connectDB().then(() => seedAdmin());

// Security
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'cdn.tailwindcss.com', 'cdn.jsdelivr.net'],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'cdn.tailwindcss.com', 'fonts.googleapis.com'],
      fontSrc: ["'self'", 'fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'img.youtube.com', 'i.ytimg.com'],
      frameSrc: ["'self'", 'https://www.youtube.com']
    }
  }
}));

// Middleware
app.use(compression());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(methodOverride('_method'));
app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: process.env.NODE_ENV === 'production', maxAge: 60000 }
}));
app.use(flash());

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout extractScripts', true);
app.set('layout extractStyles', true);
app.set('layout', 'layouts/main');

// Global locals (flash + current user)
app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.currentUser = null;
  res.locals.sections = sections;

  const token = req.cookies && req.cookies.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      res.locals.currentUser = { id: decoded.userId, role: decoded.role };
    } catch (_) {}
  }
  next();
});

// Routes
app.use('/', require('./routes/auth'));
app.use('/', require('./routes/topics'));
app.use('/', require('./routes/materials'));
app.use('/', require('./routes/videos'));
app.use('/', require('./routes/tests'));
app.use('/', require('./routes/sections'));
app.use('/', require('./routes/admin'));

// Profile page
const auth = require('./middleware/auth');
const Test = require('./models/Test');
app.get('/profile', auth, async (req, res) => {
  try {
    const [userDoc, allTopics, allTests] = await Promise.all([
      User.findById(req.user.id)
        .populate('testResults.testId', 'title topicId')
        .populate('completedTopics', 'title'),
      Topic.find({ isPublished: true }).sort({ order: 1, createdAt: 1 }),
      Test.find({ topicId: { $exists: true, $ne: null } }).select('title topicId')
    ]);

    // Best result per test
    const bestPerTest = {};
    userDoc.testResults.forEach(r => {
      const key = r.testId ? r.testId._id.toString() : 'unknown';
      if (!bestPerTest[key] || r.percentage > bestPerTest[key].percentage) {
        bestPerTest[key] = r;
      }
    });

    // Per-topic breakdown: { topicId -> { completed, testTitle, bestPct } }
    const completedSet = new Set(userDoc.completedTopics.map(t => t._id.toString()));
    const testByTopic  = {};
    allTests.forEach(t => { testByTopic[t.topicId.toString()] = t; });

    const topicProgress = allTopics.map(topic => {
      const tid  = topic._id.toString();
      const test = testByTopic[tid];
      let bestPct = null;
      if (test && bestPerTest[test._id.toString()]) {
        bestPct = bestPerTest[test._id.toString()].percentage;
      }
      return {
        _id:       topic._id,
        title:     topic.title,
        completed: completedSet.has(tid),
        testTitle: test ? test.title : null,
        bestPct
      };
    });

    // Completed tests count (unique topics with a result)
    const testedTopics = new Set(
      Object.values(bestPerTest)
        .filter(r => r.testId && r.testId.topicId)
        .map(r => r.testId.topicId.toString())
    );
    const avgPct = Object.values(bestPerTest).length > 0
      ? Math.round(Object.values(bestPerTest).reduce((s, r) => s + r.percentage, 0) / Object.values(bestPerTest).length)
      : 0;

    res.render('pages/profile', {
      title: 'Mening profilim',
      layout: 'layouts/main',
      user: userDoc,
      topicCount: allTopics.length,
      topicProgress,
      testedCount: testedTopics.size,
      testTotal:   allTests.length,
      avgPct,
      bestResults: Object.values(bestPerTest),
      allResults:  userDoc.testResults
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/main' });
  }
});

// Home page
app.get('/', async (req, res) => {
  try {
    const topics = await Topic.find({ isPublished: true }).sort({ order: 1, createdAt: 1 }).limit(6);
    res.render('pages/index', { title: 'Informatika va axborot texnologiyalari', layout: 'layouts/main', topics });
  } catch (err) {
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/main' });
  }
});

// 404
app.use((req, res) => {
  res.status(404).render('pages/errors/404', { title: '404 - Sahifa topilmadi', layout: 'layouts/main' });
});

// Multer xatolari (fayl turi, hajm, papka) — AJAX uchun JSON qaytaradi
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || (err && err.message && err.message.includes('ruxsat'))) {
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (isAjax) return res.status(400).json({ error: err.message });
    req.flash('error', err.message);
    return res.redirect('back');
  }
  next(err);
});

// 500
app.use((err, req, res, next) => {
  console.error(err.stack);
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
  if (isAjax) return res.status(500).json({ error: 'Server xatosi' });
  res.status(500).render('pages/errors/500', { title: '500 - Server xatosi', layout: 'layouts/main' });
});

// Seed admin
async function seedAdmin() {
  const existing = await User.findOne({ role: 'admin' });
  if (!existing) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await User.create({
      firstName: 'Admin',
      lastName: 'IAT',
      email: process.env.ADMIN_EMAIL,
      passwordHash,
      role: 'admin'
    });
    console.log('Admin yaratildi:', process.env.ADMIN_EMAIL);
  }
}

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server ishga tushdi: http://localhost:${PORT}`));
}
module.exports = app;
