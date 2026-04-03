const test = require('node:test');
const assert = require('node:assert/strict');

const {
  isMediaConfigured,
  signUploadParams
} = require('../services/mediaService');

test('isMediaConfigured returns false when credentials are missing', () => {
  const prev = {
    cloud: process.env.CLOUDINARY_CLOUD_NAME,
    key: process.env.CLOUDINARY_API_KEY,
    secret: process.env.CLOUDINARY_API_SECRET
  };

  delete process.env.CLOUDINARY_CLOUD_NAME;
  delete process.env.CLOUDINARY_API_KEY;
  delete process.env.CLOUDINARY_API_SECRET;

  assert.equal(isMediaConfigured(), false);

  process.env.CLOUDINARY_CLOUD_NAME = prev.cloud;
  process.env.CLOUDINARY_API_KEY = prev.key;
  process.env.CLOUDINARY_API_SECRET = prev.secret;
});

test('signUploadParams returns signed payload when configured', () => {
  const prev = {
    cloud: process.env.CLOUDINARY_CLOUD_NAME,
    key: process.env.CLOUDINARY_API_KEY,
    secret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_UPLOAD_FOLDER
  };

  process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
  process.env.CLOUDINARY_API_KEY = 'demo-key';
  process.env.CLOUDINARY_API_SECRET = 'demo-secret';
  process.env.CLOUDINARY_UPLOAD_FOLDER = 'shega/test';

  const signed = signUploadParams({ publicId: 'listing_123' });
  assert.equal(signed.cloudName, 'demo-cloud');
  assert.equal(signed.apiKey, 'demo-key');
  assert.ok(signed.signature);
  assert.ok(signed.timestamp);
  assert.equal(signed.public_id, 'listing_123');

  process.env.CLOUDINARY_CLOUD_NAME = prev.cloud;
  process.env.CLOUDINARY_API_KEY = prev.key;
  process.env.CLOUDINARY_API_SECRET = prev.secret;
  process.env.CLOUDINARY_UPLOAD_FOLDER = prev.folder;
});
