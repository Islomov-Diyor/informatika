const path = require('path');
const { validationResult } = require('express-validator');
const Material = require('../models/Material');
const Video = require('../models/Video');
const Test = require('../models/Test');
const { sections, getSection } = require('../config/sections');

function sectionOr404(req, res, layout = 'layouts/main') {
  const section = getSection(req.params.slug);
  if (!section) {
    res.status(404).render('pages/errors/404', { title: '404', layout });
    return null;
  }
  return section;
}

function extractYoutubeId(url) {
  const match = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function getMaterialType(section, bodyType) {
  return section.materialType || bodyType || 'other';
}

exports.list = (req, res) => {
  res.render('pages/sections/index', {
    title: "Bo'limlar",
    layout: 'layouts/main',
    sections
  });
};

exports.show = async (req, res) => {
  const section = sectionOr404(req, res);
  if (!section) return;

  if (section.kind === 'topics') return res.redirect(section.path || '/topics');

  try {
    const [materials, videos, tests] = await Promise.all([
      Material.find({ section: section.slug }).sort({ createdAt: -1 }),
      Video.find({ section: section.slug }).sort({ createdAt: -1 }),
      Test.find({ section: section.slug }).select('title timeLimit passingScore questions section').sort({ createdAt: -1 })
    ]);

    res.render('pages/sections/show', {
      title: section.title,
      layout: 'layouts/main',
      section,
      sections,
      materials,
      videos,
      tests
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/main' });
  }
};

exports.adminIndex = async (req, res) => {
  try {
    const [materials, videos, tests] = await Promise.all([
      Material.aggregate([{ $group: { _id: '$section', count: { $sum: 1 } } }]),
      Video.aggregate([{ $group: { _id: '$section', count: { $sum: 1 } } }]),
      Test.aggregate([{ $group: { _id: '$section', count: { $sum: 1 } } }])
    ]);

    const countsBySection = {};
    for (const row of materials) countsBySection[row._id] = { ...(countsBySection[row._id] || {}), materials: row.count };
    for (const row of videos) countsBySection[row._id] = { ...(countsBySection[row._id] || {}), videos: row.count };
    for (const row of tests) countsBySection[row._id] = { ...(countsBySection[row._id] || {}), tests: row.count };

    res.render('pages/admin/sections', {
      title: "Bo'limlar",
      layout: 'layouts/admin',
      sections,
      countsBySection
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/admin' });
  }
};

exports.adminShow = async (req, res) => {
  const section = sectionOr404(req, res, 'layouts/admin');
  if (!section) return;
  if (section.kind === 'topics') return res.redirect('/admin/topics');

  try {
    const [materials, videos, tests] = await Promise.all([
      Material.find({ section: section.slug }).sort({ createdAt: -1 }),
      Video.find({ section: section.slug }).sort({ createdAt: -1 }),
      Test.find({ section: section.slug }).sort({ createdAt: -1 })
    ]);

    res.render('pages/admin/section-detail', {
      title: section.title,
      layout: 'layouts/admin',
      section,
      materials,
      videos,
      tests
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('pages/errors/500', { title: 'Xato', layout: 'layouts/admin' });
  }
};

exports.uploadMaterial = async (req, res) => {
  const section = getSection(req.params.slug);
  if (!section || section.kind === 'topics') {
    req.flash('error', "Bo'lim topilmadi");
    return res.redirect('/admin/sections');
  }
  if (!req.file) {
    req.flash('error', 'Fayl yuklanmadi');
    return res.redirect(`/admin/sections/${section.slug}`);
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect(`/admin/sections/${section.slug}`);
  }

  try {
    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    await Material.create({
      section: section.slug,
      type: getMaterialType(section, req.body.type),
      title: req.body.title,
      description: req.body.description || '',
      fileUrl: `/uploads/materials/${req.file.filename}`,
      fileName: req.file.originalname,
      fileType: ext,
      fileSize: req.file.size
    });
    req.flash('success', 'Material yuklandi');
    res.redirect(`/admin/sections/${section.slug}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect(`/admin/sections/${section.slug}`);
  }
};

exports.createVideo = async (req, res) => {
  const section = getSection(req.params.slug);
  if (!section || section.kind !== 'videos') {
    req.flash('error', "Bu bo'limga video qo'shib bo'lmaydi");
    return res.redirect('/admin/sections');
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect(`/admin/sections/${section.slug}`);
  }

  const youtubeId = extractYoutubeId(req.body.youtubeUrl);
  if (!youtubeId) {
    req.flash('error', "Noto'g'ri YouTube URL");
    return res.redirect(`/admin/sections/${section.slug}`);
  }

  try {
    await Video.create({
      section: section.slug,
      title: req.body.title,
      description: req.body.description || '',
      youtubeUrl: req.body.youtubeUrl,
      youtubeId,
      duration: req.body.duration || ''
    });
    req.flash('success', "Video qo'shildi");
    res.redirect(`/admin/sections/${section.slug}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect(`/admin/sections/${section.slug}`);
  }
};

exports.showCreateTest = (req, res) => {
  const section = sectionOr404(req, res, 'layouts/admin');
  if (!section) return;
  if (section.kind !== 'tests') return res.redirect(`/admin/sections/${section.slug}`);

  res.render('pages/admin/section-test-create', {
    title: 'Test yaratish',
    layout: 'layouts/admin',
    section
  });
};
