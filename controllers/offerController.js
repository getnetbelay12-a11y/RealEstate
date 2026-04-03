const Offer = require('../models/Offer');
const Property = require('../models/Property');

function canViewOffer(offer, userId, roles) {
  if (roles.includes('admin')) return true;
  if (String(offer.buyerUserId) === String(userId)) return true;
  if (offer.sellerUserId && String(offer.sellerUserId) === String(userId)) return true;
  return false;
}

exports.createOffer = async (req, res) => {
  try {
    const { propertyId, amount, currency = 'ETB', message, expiresAt } = req.body;
    const buyerUserId = req.user?.userId || req.body.buyerUserId;

    if (!propertyId || !amount || !buyerUserId) {
      return res.status(400).json({ error: 'propertyId, amount, and buyer user are required' });
    }

    const property = await Property.findById(propertyId).lean();
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    const offer = await Offer.create({
      propertyId,
      buyerUserId,
      sellerUserId: property.ownerUserId || undefined,
      amount,
      currency,
      message,
      expiresAt
    });

    return res.status(201).json(offer);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getOffers = async (req, res) => {
  try {
    const { propertyId, status, as = 'all', limit = 50, skip = 0 } = req.query;
    const filter = {};

    if (propertyId) filter.propertyId = propertyId;
    if (status) filter.status = status;

    if (req.authType === 'user' && !req.user.roles.includes('admin')) {
      if (as === 'buyer') {
        filter.buyerUserId = req.user.userId;
      } else if (as === 'seller') {
        filter.sellerUserId = req.user.userId;
      } else {
        filter.$or = [{ buyerUserId: req.user.userId }, { sellerUserId: req.user.userId }];
      }
    }

    const parsedLimit = Math.min(Number(limit) || 50, 100);
    const parsedSkip = Number(skip) || 0;

    const offers = await Offer.find(filter)
      .populate('propertyId', 'title listingType price status')
      .populate('buyerUserId', 'firstName lastName phone')
      .populate('sellerUserId', 'firstName lastName phone')
      .sort({ createdAt: -1 })
      .skip(parsedSkip)
      .limit(parsedLimit)
      .lean();

    const total = await Offer.countDocuments(filter);

    return res.json({
      offers,
      total,
      limit: parsedLimit,
      skip: parsedSkip
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getOfferById = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id)
      .populate('propertyId', 'title listingType price status')
      .populate('buyerUserId', 'firstName lastName phone')
      .populate('sellerUserId', 'firstName lastName phone')
      .lean();

    if (!offer) {
      return res.status(404).json({ error: 'Offer not found' });
    }

    if (req.authType === 'user' && !canViewOffer(offer, req.user.userId, req.user.roles)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    return res.json(offer);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.respondOffer = async (req, res) => {
  try {
    const { action, counterAmount, message } = req.body;
    const offer = await Offer.findById(req.params.id);
    if (!offer) {
      return res.status(404).json({ error: 'Offer not found' });
    }

    if (req.authType === 'user') {
      const isAdmin = req.user.roles.includes('admin');
      const isSeller = offer.sellerUserId && String(offer.sellerUserId) === String(req.user.userId);
      const isBuyer = String(offer.buyerUserId) === String(req.user.userId);
      if (!isAdmin && !isSeller && !isBuyer) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    if (!['accept', 'reject', 'counter', 'withdraw'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action' });
    }

    if (action === 'accept') {
      offer.status = 'accepted';
      await offer.save();
      return res.json(offer);
    }

    if (action === 'reject') {
      offer.status = 'rejected';
      await offer.save();
      return res.json(offer);
    }

    if (action === 'withdraw') {
      offer.status = 'withdrawn';
      await offer.save();
      return res.json(offer);
    }

    if (action === 'counter') {
      if (!counterAmount) {
        return res.status(400).json({ error: 'counterAmount is required for counter action' });
      }

      offer.status = 'countered';
      await offer.save();

      const counter = await Offer.create({
        propertyId: offer.propertyId,
        buyerUserId: offer.buyerUserId,
        sellerUserId: offer.sellerUserId,
        amount: counterAmount,
        currency: offer.currency,
        message: message || 'Counter offer',
        parentOfferId: offer._id,
        status: 'sent'
      });

      offer.latestCounterOfferId = counter._id;
      await offer.save();

      return res.json({
        originalOffer: offer,
        counterOffer: counter
      });
    }

    return res.status(400).json({ error: 'Invalid action' });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
