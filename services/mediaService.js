const { v2: cloudinary } = require('cloudinary');

function isMediaConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function ensureConfigured() {
  if (!isMediaConfigured()) {
    const error = new Error('Media service is not configured');
    error.statusCode = 503;
    throw error;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

function signUploadParams({
  folder,
  publicId,
  tags,
  context,
  overwrite = false
}) {
  ensureConfigured();

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = {
    timestamp,
    folder: folder || process.env.CLOUDINARY_UPLOAD_FOLDER || 'shega/listings',
    overwrite
  };

  if (publicId) paramsToSign.public_id = publicId;
  if (tags) paramsToSign.tags = Array.isArray(tags) ? tags.join(',') : String(tags);
  if (context) paramsToSign.context = context;

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET
  );

  return {
    ...paramsToSign,
    signature,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/auto/upload`
  };
}

function buildOptimizedImageUrl({
  publicId,
  width,
  height,
  crop = 'fill',
  quality = 'auto',
  format = 'auto',
  gravity = 'auto'
}) {
  ensureConfigured();

  const transformation = [{ quality, fetch_format: format }];

  if (width || height) {
    transformation.push({
      crop,
      gravity,
      width: width ? Number(width) : undefined,
      height: height ? Number(height) : undefined
    });
  }

  return cloudinary.url(publicId, {
    secure: true,
    transformation
  });
}

async function deleteAsset(publicId, resourceType = 'image') {
  ensureConfigured();
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = {
  isMediaConfigured,
  signUploadParams,
  buildOptimizedImageUrl,
  deleteAsset
};
