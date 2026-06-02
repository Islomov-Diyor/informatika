const { validationResult } = require('express-validator');
const Test = require('../models/Test');
const User = require('../models/User');

// GET /api/topics/:id/tests
exports.getByTopic = async (req, res) => {
  try {
    const tests = await Test.find({ topicId: req.params.id })
      .select('title timeLimit passingScore questions')
      .sort({ createdAt: 1 });
    res.json(tests);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// GET /api/tests/:id  (isCorrect ko'rinmaydi)
exports.getOne = async (req, res) => {
  try {
    const test = await Test.findById(req.params.id).lean();
    if (!test) return res.status(404).json({ error: 'Topilmadi' });
    test.questions = test.questions.map(q => ({
      _id: q._id,
      questionText: q.questionText,
      points: q.points,
      options: q.options.map(o => ({ _id: o._id, text: o.text }))
    }));
    res.json(test);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// POST /api/topics/:id/tests  (admin)
exports.create = async (req, res) => {
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (isAjax) return res.status(400).json({ error: errors.array()[0].msg });
    req.flash('error', errors.array()[0].msg);
    return res.redirect(req.params.slug ? `/admin/sections/${req.params.slug}/test/create` : `/admin/topics/${req.params.id}/test/create`);
  }
  try {
    const { title, timeLimit, passingScore, questions } = req.body;
    const parsedQuestions = Array.isArray(questions) ? questions.map(q => ({
      questionText: q.questionText,
      points: parseInt(q.points) || 1,
      options: q.options.map((opt, idx) => ({
        text: opt.text,
        isCorrect: String(q.correctOption) === String(idx)
      }))
    })) : [];

    const test = await Test.create({
      topicId: req.params.id || undefined,
      section: req.params.slug || 'mavzular-modullar',
      title,
      timeLimit: parseInt(timeLimit) || 0,
      passingScore: parseInt(passingScore) || 60,
      questions: parsedQuestions
    });
    if (isAjax) return res.json({ ok: true, _id: test._id });
    req.flash('success', 'Test muvaffaqiyatli yaratildi');
    res.redirect(req.params.slug ? `/admin/sections/${req.params.slug}` : `/admin/topics/${req.params.id}`);
  } catch (err) {
    console.error(err);
    if (isAjax) return res.status(500).json({ error: 'Server xatosi' });
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect(req.params.slug ? `/admin/sections/${req.params.slug}/test/create` : `/admin/topics/${req.params.id}/test/create`);
  }
};

// PUT /api/tests/:id  (admin)
exports.update = async (req, res) => {
  try {
    const { title, timeLimit, passingScore, questions } = req.body;
    const test = await Test.findById(req.params.id);
    if (!test) {
      req.flash('error', 'Test topilmadi');
      return res.redirect('/admin/topics');
    }
    const parsedQuestions = Array.isArray(questions) ? questions.map(q => ({
      questionText: q.questionText,
      points: parseInt(q.points) || 1,
      options: q.options.map((opt, idx) => ({
        text: opt.text,
        isCorrect: String(q.correctOption) === String(idx)
      }))
    })) : [];

    test.title = title;
    test.timeLimit = parseInt(timeLimit) || 0;
    test.passingScore = parseInt(passingScore) || 60;
    test.questions = parsedQuestions;
    await test.save();
    req.flash('success', 'Test yangilandi');
    res.redirect(`/admin/topics/${test.topicId}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('back');
  }
};

// DELETE /api/tests/:id  (admin)
exports.remove = async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      req.flash('error', 'Test topilmadi');
      return res.redirect('back');
    }
    const topicId = test.topicId;
    const section = test.section;
    await test.deleteOne();
    req.flash('success', 'Test o\'chirildi');
    res.redirect(topicId ? `/admin/topics/${topicId}` : `/admin/sections/${section}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('back');
  }
};

// POST /api/tests/:id/submit
exports.submit = async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ error: 'Test topilmadi' });

    const { answers, timeTaken } = req.body; // answers: { questionId: optionIndex }

    let score = 0;
    const details = test.questions.map(q => {
      const chosenIdx = answers ? answers[q._id.toString()] : undefined;
      const correctIdx = q.options.findIndex(o => o.isCorrect);
      const isCorrect = chosenIdx !== undefined && parseInt(chosenIdx) === correctIdx;
      if (isCorrect) score += q.points;
      return {
        questionText: q.questionText,
        chosenOption: chosenIdx !== undefined ? q.options[parseInt(chosenIdx)]?.text : null,
        correctOption: q.options[correctIdx]?.text,
        isCorrect
      };
    });

    const totalPoints = test.questions.reduce((sum, q) => sum + q.points, 0);
    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;

    const user = await User.findById(req.user.id);
    user.testResults.push({
      testId: test._id,
      score,
      totalQuestions: test.questions.length,
      percentage,
      timeTaken: parseInt(timeTaken) || 0
    });
    await user.save();

    res.json({
      score,
      totalPoints,
      percentage,
      passed: percentage >= test.passingScore,
      passingScore: test.passingScore,
      details
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// GET /api/tests/:id/results  (user's own results)
exports.results = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('testResults');
    const myResults = user.testResults.filter(r => r.testId.toString() === req.params.id);
    res.json(myResults);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// ---- View renderers ----
exports.showTestPage = async (req, res) => {
  try {
    const test = await Test.findById(req.params.testId).lean();
    if (!test) return res.status(404).render('pages/errors/404', { title: '404', layout: 'layouts/main' });

    // isCorrect ni yashirish
    test.questions = test.questions.map(q => ({
      _id: q._id,
      questionText: q.questionText,
      points: q.points,
      options: q.options.map(o => ({ _id: o._id, text: o.text }))
    }));

    res.render('pages/topics/test', {
      title: test.title,
      layout: 'layouts/main',
      test,
      topicId: req.params.id || null,
      sectionSlug: req.params.slug || null,
      returnUrl: req.params.slug ? `/sections/${req.params.slug}` : `/topics/${req.params.id}`
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/main' });
  }
};

// Admin: show create test page
exports.showCreatePage = async (req, res) => {
  try {
    const Topic = require('../models/Topic');
    const topic = await Topic.findById(req.params.id);
    if (!topic) return res.status(404).render('pages/errors/404', { title: '404', layout: 'layouts/admin' });
    res.render('pages/admin/test-create', {
      title: 'Test yaratish',
      layout: 'layouts/admin',
      topic
    });
  } catch (err) {
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/admin' });
  }
};
