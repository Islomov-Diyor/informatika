const { validationResult } = require('express-validator');
const Video = require('../models/Video');

function extractYoutubeId(url) {
  const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

// GET /api/topics/:id/videos
exports.getByTopic = async (req, res) => {
  try {
    const videos = await Video.find({ topicId: req.params.id }).sort({ createdAt: 1 });
    res.json(videos);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// POST /api/topics/:id/videos
exports.create = async (req, res) => {
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (isAjax) return res.status(400).json({ error: errors.array()[0].msg });
    req.flash('error', errors.array()[0].msg);
    return res.redirect(`/admin/topics/${req.params.id}`);
  }
  const youtubeId = extractYoutubeId(req.body.youtubeUrl);
  if (!youtubeId) {
    if (isAjax) return res.status(400).json({ error: 'Noto\'g\'ri YouTube URL' });
    req.flash('error', 'Noto\'g\'ri YouTube URL');
    return res.redirect(`/admin/topics/${req.params.id}`);
  }
  try {
    await Video.create({
      topicId: req.params.id,
      title: req.body.title,
      description: req.body.description || '',
      youtubeUrl: req.body.youtubeUrl,
      youtubeId,
      duration: req.body.duration || ''
    });
    if (isAjax) return res.json({ ok: true });
    req.flash('success', 'Video muvaffaqiyatli qo\'shildi');
    res.redirect(`/admin/topics/${req.params.id}`);
  } catch (err) {
    console.error(err);
    if (isAjax) return res.status(500).json({ error: 'Server xatosi' });
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect(`/admin/topics/${req.params.id}`);
  }
};

// DELETE /api/videos/:id
exports.remove = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      req.flash('error', 'Video topilmadi');
      return res.redirect('back');
    }
    const topicId = video.topicId;
    const section = video.section;
    await video.deleteOne();
    req.flash('success', 'Video o\'chirildi');
    res.redirect(topicId ? `/admin/topics/${topicId}` : `/admin/sections/${section}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('back');
  }
};
