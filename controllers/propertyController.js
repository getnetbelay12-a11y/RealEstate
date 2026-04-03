const Property = require('../models/Property');
const { enqueueListingEvent } = require('../services/listingEventQueue');

function isTrue(value) {
  return ['true', '1', 'yes'].includes(String(value).toLowerCase());
}

function parseSort(sortBy) {
  switch (sortBy) {
    case 'price_asc':
      return { price: 1 };
    case 'price_desc':
      return { price: -1 };
    case 'views':
      return { views: -1 };
    case 'featured':
      return { isFeatured: -1, listedAt: -1 };
    default:
      return { listedAt: -1 };
  }
}

exports.createProperty = async (req, res) => {
  try {
    const payload = { ...req.body };

    if (req.authType === 'user' && req.user?.userId) {
      payload.ownerUserId = req.user.userId;
      payload.lastActiveAt = new Date();
    }

    const property = await Property.create(payload);
    enqueueListingEvent({
      type: 'property_created',
      propertyId: String(property._id)
    });
    res.status(201).json(property);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAllProperties = async (req, res) => {
  try {
    const {
      propertyType,
      listingType,
      status,
      city,
      minPrice, 
      maxPrice,
      minArea,
      maxArea,
      bedrooms,
      verifiedOnly,
      lat,
      lng,
      radiusKm = 15,
      sortBy = 'newest',
      limit = 50,
      skip = 0
    } = req.query;

    const filter = {};

    if (propertyType) filter.propertyType = propertyType;
    if (listingType) filter.listingType = listingType;
    if (status) filter.status = status;
    else filter.status = { $nin: ['withdrawn', 'expired'] };

    if (city) filter['address.city'] = new RegExp(city, 'i');

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (minArea || maxArea) {
      filter.area = {};
      if (minArea) filter.area.$gte = Number(minArea);
      if (maxArea) filter.area.$lte = Number(maxArea);
    }

    if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };
    if (isTrue(verifiedOnly)) filter.verificationStatus = 'verified';

    if (lat && lng) {
      filter.geoLocation = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [Number(lng), Number(lat)]
          },
          $maxDistance: Number(radiusKm) * 1000
        }
      };
    }

    const parsedLimit = Math.min(Number(limit) || 50, 100);
    const parsedSkip = Number(skip) || 0;

    const properties = await Property.find(filter)
      .populate('agentId', 'firstName lastName phone email')
      .sort(parseSort(sortBy))
      .skip(parsedSkip)
      .limit(parsedLimit)
      .lean();

    const total = await Property.countDocuments(filter);

    res.json({
      properties,
      total,
      limit: parsedLimit,
      skip: parsedSkip
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getPropertyById = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate('agentId', 'firstName lastName phone email telegramChatId')
      .lean();
    
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    await Property.updateOne({ _id: property._id }, { $inc: { views: 1 } });

    res.json(property);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateProperty = async (req, res) => {
  try {
    const existing = await Property.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Property not found' });
    }

    if (req.authType === 'user') {
      const isAdmin = req.user.roles.includes('admin');
      const isOwner = String(existing.ownerUserId || '') === String(req.user.userId);

      if (!isAdmin && existing.ownerUserId && !isOwner) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    const updates = {
      ...req.body,
      lastActiveAt: new Date()
    };

    if (req.authType === 'user' && !existing.ownerUserId) {
      updates.ownerUserId = req.user.userId;
    }

    const property = await Property.findByIdAndUpdate(req.params.id, updates, { new: true });

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }
    
    enqueueListingEvent({
      type: 'property_updated',
      propertyId: String(property._id)
    });

    res.json(property);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    if (req.authType === 'user') {
      const isAdmin = req.user.roles.includes('admin');
      const isOwner = String(property.ownerUserId || '') === String(req.user.userId);
      if (!isAdmin && property.ownerUserId && !isOwner) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    await Property.deleteOne({ _id: property._id });
    enqueueListingEvent({
      type: 'property_deleted',
      propertyId: String(property._id)
    });

    res.json({ message: 'Property deleted' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.searchProperties = async (req, res) => {
  try {
    const {
      q,
      type,
      listing,
      minPrice,
      maxPrice,
      city,
      verifiedOnly,
      bedrooms,
      minArea,
      maxArea,
      lat,
      lng,
      radiusKm = 15
    } = req.query;

    const filter = { status: { $in: ['available', 'pending'] } };

    if (type) filter.propertyType = type;
    if (listing) filter.listingType = listing;
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (isTrue(verifiedOnly)) filter.verificationStatus = 'verified';
    if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };

    if (minArea || maxArea) {
      filter.area = {};
      if (minArea) filter.area.$gte = Number(minArea);
      if (maxArea) filter.area.$lte = Number(maxArea);
    }

    if (q) {
      filter.$or = [
        { title: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { 'address.street': new RegExp(q, 'i') }
      ];
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (lat && lng) {
      filter.geoLocation = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [Number(lng), Number(lat)]
          },
          $maxDistance: Number(radiusKm) * 1000
        }
      };
    }

    const properties = await Property.find(filter)
      .populate('agentId', 'firstName lastName phone')
      .sort({ isFeatured: -1, listedAt: -1 })
      .limit(20)
      .lean();

    res.json(properties);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
