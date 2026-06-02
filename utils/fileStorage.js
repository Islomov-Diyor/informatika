const path = require('path');
const fs = require('fs');
const { Readable } = require('stream');
const mongoose = require('mongoose');
const { ObjectId, GridFSBucket } = require('mongodb');

function gridFsEnabled() {
  return process.env.FILE_STORAGE === 'gridfs';
}

function getGridFsBucket() {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB hali ulanmagan');
  }
  return new GridFSBucket(mongoose.connection.db, { bucketName: 'materialFiles' });
}

function uploadToGridFs(file) {
  const bucket = getGridFsBucket();
  const fileId = new ObjectId();

  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStreamWithId(fileId, file.originalname, {
      contentType: file.mimetype,
      metadata: {
        originalName: file.originalname,
        size: file.size
      }
    });

    stream.on('error', reject);
    stream.on('finish', () => resolve(fileId.toString()));
    Readable.from(file.buffer).pipe(stream);
  });
}

async function saveUploadedMaterial(file) {
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');

  if (gridFsEnabled()) {
    const storageId = await uploadToGridFs(file);
    return {
      fileUrl: `/api/materials/file/${storageId}`,
      storage: 'gridfs',
      storageId,
      fileName: file.originalname,
      fileType: ext,
      fileSize: file.size
    };
  }

  return {
    fileUrl: `/uploads/materials/${file.filename}`,
    storage: 'local',
    storageId: null,
    fileName: file.originalname,
    fileType: ext,
    fileSize: file.size
  };
}

async function removeStoredMaterial(material) {
  if (material.storage === 'gridfs' && material.storageId) {
    const bucket = getGridFsBucket();
    await bucket.delete(new ObjectId(material.storageId));
    return;
  }

  if (!material.fileUrl || /^https?:\/\//i.test(material.fileUrl)) return;
  const filePath = path.join(__dirname, '../public', material.fileUrl);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

async function streamStoredMaterial(material, res, disposition = 'attachment') {
  const fileName = material.fileName || 'material';

  if (material.storage === 'gridfs' && material.storageId) {
    const bucket = getGridFsBucket();
    res.setHeader('Content-Type', material.fileType === 'pdf'
      ? 'application/pdf'
      : 'application/octet-stream');
    res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(fileName)}"`);
    return bucket.openDownloadStream(new ObjectId(material.storageId)).pipe(res);
  }

  if (/^https?:\/\//i.test(material.fileUrl)) {
    return res.redirect(material.fileUrl);
  }

  const filePath = path.join(__dirname, '../public', material.fileUrl);
  if (disposition === 'inline') {
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileName)}"`);
    return res.sendFile(filePath);
  }

  return res.download(filePath, fileName || path.basename(filePath));
}

module.exports = {
  gridFsEnabled,
  saveUploadedMaterial,
  removeStoredMaterial,
  streamStoredMaterial
};
