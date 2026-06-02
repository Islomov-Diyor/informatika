const path = require('path');
const fs = require('fs');
const { Readable } = require('stream');
const { v4: uuidv4 } = require('uuid');
const { v2: cloudinary } = require('cloudinary');

function cloudinaryEnabled() {
  return Boolean(
    process.env.CLOUDINARY_URL ||
    (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
  );
}

function configureCloudinary() {
  if (process.env.CLOUDINARY_URL) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

function uploadBuffer(buffer, options) {
  configureCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    Readable.from(buffer).pipe(stream);
  });
}

async function saveUploadedMaterial(file) {
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');

  if (cloudinaryEnabled()) {
    const result = await uploadBuffer(file.buffer, {
      folder: 'iat-platform/materials',
      public_id: uuidv4(),
      resource_type: 'raw',
      use_filename: false
    });

    return {
      fileUrl: result.secure_url,
      storage: 'cloudinary',
      storageId: result.public_id,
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
  if (material.storage === 'cloudinary' && material.storageId && cloudinaryEnabled()) {
    configureCloudinary();
    await cloudinary.uploader.destroy(material.storageId, { resource_type: 'raw' });
    return;
  }

  if (!material.fileUrl || /^https?:\/\//i.test(material.fileUrl)) return;
  const filePath = path.join(__dirname, '../public', material.fileUrl);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

module.exports = {
  cloudinaryEnabled,
  saveUploadedMaterial,
  removeStoredMaterial
};
