const Property = require('../models/Property');
const { isSearchSyncEnabled, searchListingsFromIndex } = require('../services/searchIndexService');

function isTrue(value) {
  return ['true', '1', 'yes'].includes(String(value).toLowerCase());
}

function mapSort(sortBy) {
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

async function mongoFallbackSearch(req) {
  const {
    listingType,
    propertyType,
    city,
    q,
    minPrice,
    maxPrice,
    bedrooms,
    verifiedOnly,
    sortBy = 'featured',
    limit = 40,
    skip = 0
  } = req.query;

  const filter = {
    status: { $nin: ['withdrawn', 'expired'] }
  };

  if (listingType) filter.listingType = listingType;
  if (propertyType) filter.propertyType = propertyType;
  if (city) filter['address.city'] = new RegExp(city, 'i');
  if (isTrue(verifiedOnly)) filter.verificationStatus = 'verified';
  if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };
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

  const parsedLimit = Math.min(Number(limit) || 40, 100);
  const parsedSkip = Number(skip) || 0;

  const properties = await Property.find(filter)
    .sort(mapSort(sortBy))
    .skip(parsedSkip)
    .limit(parsedLimit)
    .lean();

  const total = await Property.countDocuments(filter);

  return {
    source: 'mongo_fallback',
    properties,
    total,
    limit: parsedLimit,
    skip: parsedSkip
  };
}

exports.searchListings = async (req, res) => {
  try {
    if (!isSearchSyncEnabled()) {
      const result = await mongoFallbackSearch(req);
      return res.json(result);
    }

    const {
      listingType,
      propertyType,
      city,
      q,
      minPrice,
      maxPrice,
      bedrooms,
      verifiedOnly,
      lat,
      lng,
      radiusKm,
      sortBy = 'featured',
      limit = 40,
      skip = 0
    } = req.query;

    const indexed = await searchListingsFromIndex({
      listingType,
      propertyType,
      city,
      q,
      minPrice,
      maxPrice,
      bedrooms,
      verifiedOnly: isTrue(verifiedOnly),
      lat,
      lng,
      radiusKm,
      sortBy,
      limit,
      skip
    });

    if (!indexed.propertyIds.length) {
      return res.json({
        source: 'search_index',
        properties: [],
        total: indexed.total,
        limit: Math.min(Number(limit) || 40, 100),
        skip: Number(skip) || 0
      });
    }

    const docs = await Property.find({ _id: { $in: indexed.propertyIds } }).lean();
    const byId = new Map(docs.map((doc) => [String(doc._id), doc]));
    const ordered = indexed.propertyIds.map((id) => byId.get(id)).filter(Boolean);

    return res.json({
      source: 'search_index',
      properties: ordered,
      total: indexed.total,
      limit: Math.min(Number(limit) || 40, 100),
      skip: Number(skip) || 0
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
