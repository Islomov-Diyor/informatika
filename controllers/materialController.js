const path = require('path');
const fs = require('fs');
const { validationResult } = require('express-validator');
const Material = require('../models/Material');

// GET /api/topics/:id/materials
exports.getByTopic = async (req, res) => {
  try {
    const materials = await Material.find({ topicId: req.params.id }).sort({ createdAt: 1 });
    res.json(materials);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// POST /api/topics/:id/materials
exports.upload = async (req, res) => {
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
  if (!req.file) {
    if (isAjax) return res.status(400).json({ error: 'Fayl yuklanmadi' });
    req.flash('error', 'Fayl yuklanmadi');
    return res.redirect(`/admin/topics/${req.params.id}`);
  }
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    if (isAjax) return res.status(400).json({ error: errors.array()[0].msg });
    req.flash('error', errors.array()[0].msg);
    return res.redirect(`/admin/topics/${req.params.id}`);
  }
  try {
    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    await Material.create({
      topicId: req.params.id,
      type: req.body.type || 'other',
      title: req.body.title,
      description: req.body.description || '',
      fileUrl: `/uploads/materials/${req.file.filename}`,
      fileName: req.file.originalname,
      fileType: ext,
      fileSize: req.file.size
    });
    if (isAjax) return res.json({ ok: true });
    req.flash('success', 'Material muvaffaqiyatli yuklandi');
    res.redirect(`/admin/topics/${req.params.id}`);
  } catch (err) {
    console.error(err);
    if (isAjax) return res.status(500).json({ error: 'Server xatosi' });
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect(`/admin/topics/${req.params.id}`);
  }
};

// DELETE /api/materials/:id
exports.remove = async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) {
      req.flash('error', 'Material topilmadi');
      return res.redirect('back');
    }
    const filePath = path.join(__dirname, '../public', material.fileUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    const topicId = material.topicId;
    const section = material.section;
    await material.deleteOne();
    req.flash('success', 'Material o\'chirildi');
    res.redirect(topicId ? `/admin/topics/${topicId}` : `/admin/sections/${section}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Xatolik yuz berdi');
    res.redirect('back');
  }
};

// GET /api/materials/:id/download
exports.download = async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).send('Topilmadi');
    material.downloadCount += 1;
    await material.save();
    const filePath = path.join(__dirname, '../public', material.fileUrl);
    res.download(filePath, material.fileName || path.basename(filePath));
  } catch (err) {
    console.error(err);
    res.status(500).send('Server xatosi');
  }
};
