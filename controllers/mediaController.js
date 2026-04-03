const {
  isMediaConfigured,
  signUploadParams,
  buildOptimizedImageUrl,
  deleteAsset
} = require('../services/mediaService');

exports.getMediaStatus = async (_req, res) => {
  return res.json({
    configured: isMediaConfigured()
  });
};

exports.createUploadSignature = async (req, res) => {
  try {
    const { folder, publicId, tags, context, overwrite } = req.body;
    const signed = signUploadParams({
      folder,
      publicId,
      tags,
      context,
      overwrite
    });

    return res.json(signed);
  } catch (error) {
    const statusCode = error.statusCode || 400;
    return res.status(statusCode).json({ error: error.message });
  }
};

exports.getOptimizedImage = async (req, res) => {
  try {
    const { publicId, width, height, crop, quality, format, gravity } = req.query;
    if (!publicId) {
      return res.status(400).json({ error: 'publicId is required' });
    }

    const url = buildOptimizedImageUrl({
      publicId,
      width,
      height,
      crop,
      quality,
      format,
      gravity
    });

    return res.json({
      publicId,
      url
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;
    return res.status(statusCode).json({ error: error.message });
  }
};

exports.deleteMediaAsset = async (req, res) => {
  try {
    const { publicId, resourceType = 'image' } = req.body;
    if (!publicId) {
      return res.status(400).json({ error: 'publicId is required' });
    }

    const result = await deleteAsset(publicId, resourceType);
    return res.json({
      message: 'Media asset delete requested',
      result
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;
    return res.status(statusCode).json({ error: error.message });
  }
};
