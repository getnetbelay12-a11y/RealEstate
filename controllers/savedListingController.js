const SavedListing = require('../models/SavedListing');

exports.saveListing = async (req, res) => {
  try {
    const { propertyId, notes } = req.body;
    const userId = req.body.userId || req.user?.userId;

    if (!userId || !propertyId) {
      return res.status(400).json({ error: 'userId and propertyId are required' });
    }

    if (req.authType === 'user' && String(userId) !== String(req.user.userId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const savedListing = await SavedListing.findOneAndUpdate(
      { userId, propertyId },
      { $set: { notes } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate('propertyId', 'title price listingType propertyType status verificationStatus images address');

    return res.status(201).json(savedListing);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getSavedListings = async (req, res) => {
  try {
    const { limit = 50, skip = 0 } = req.query;
    const userId = req.query.userId || req.user?.userId;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    if (req.authType === 'user' && String(userId) !== String(req.user.userId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const filter = { userId };

    const savedListings = await SavedListing.find(filter)
      .populate('propertyId', 'title price listingType propertyType status verificationStatus images address')
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await SavedListing.countDocuments(filter);

    return res.json({
      savedListings,
      total,
      limit: Number(limit),
      skip: Number(skip)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.removeSavedListing = async (req, res) => {
  try {
    const userId = req.query.userId || req.user?.userId;
    const filter = { _id: req.params.id };

    if (userId) {
      filter.userId = userId;
    }

    if (req.authType === 'user' && userId && String(userId) !== String(req.user.userId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const savedListing = await SavedListing.findOneAndDelete(filter);

    if (!savedListing) {
      return res.status(404).json({ error: 'Saved listing not found' });
    }

    return res.json({ message: 'Saved listing removed' });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
