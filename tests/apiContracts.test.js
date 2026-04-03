const test = require('node:test');
const assert = require('node:assert/strict');

const propertyController = require('../controllers/propertyController');
const offerController = require('../controllers/offerController');
const Property = require('../models/Property');
const Offer = require('../models/Offer');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

function createQueryChain(result) {
  return {
    populate() {
      return this;
    },
    sort() {
      return this;
    },
    skip() {
      return this;
    },
    limit() {
      return this;
    },
    lean: async () => result
  };
}

test('property list contract returns paginated shape', async () => {
  const originalFind = Property.find;
  const originalCountDocuments = Property.countDocuments;

  const sampleProperty = {
    _id: '65f0c1f9e48f78c6f3f50001',
    title: 'Bole Apartment',
    listingType: 'sale',
    price: 5000000
  };

  Property.find = () => createQueryChain([sampleProperty]);
  Property.countDocuments = async () => 1;

  try {
    const req = { query: { city: 'Addis', limit: '10', skip: '0' } };
    const res = createMockRes();

    await propertyController.getAllProperties(req, res);

    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body.properties));
    assert.equal(typeof res.body.total, 'number');
    assert.equal(typeof res.body.limit, 'number');
    assert.equal(typeof res.body.skip, 'number');
    assert.equal(res.body.properties[0].title, 'Bole Apartment');
  } finally {
    Property.find = originalFind;
    Property.countDocuments = originalCountDocuments;
  }
});

test('offer list contract returns populated paginated shape', async () => {
  const originalFind = Offer.find;
  const originalCountDocuments = Offer.countDocuments;

  const sampleOffer = {
    _id: '65f0c1f9e48f78c6f3f50002',
    amount: 4500000,
    currency: 'ETB',
    status: 'sent'
  };

  Offer.find = () => createQueryChain([sampleOffer]);
  Offer.countDocuments = async () => 1;

  try {
    const req = {
      query: { limit: '20', skip: '0' },
      authType: 'user',
      user: { userId: '65f0c1f9e48f78c6f3f50003', roles: ['buyer'] }
    };
    const res = createMockRes();

    await offerController.getOffers(req, res);

    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body.offers));
    assert.equal(typeof res.body.total, 'number');
    assert.equal(typeof res.body.limit, 'number');
    assert.equal(typeof res.body.skip, 'number');
    assert.equal(res.body.offers[0].currency, 'ETB');
  } finally {
    Offer.find = originalFind;
    Offer.countDocuments = originalCountDocuments;
  }
});
