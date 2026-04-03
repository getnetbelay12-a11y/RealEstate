const Property = require('../models/Property');

function isSearchSyncEnabled() {
  return String(process.env.SEARCH_SYNC_ENABLED || 'false').toLowerCase() === 'true';
}

function getSearchBaseUrl() {
  return (process.env.SEARCH_ENGINE_URL || '').trim().replace(/\/+$/, '');
}

function getSearchIndexName() {
  return (process.env.SEARCH_INDEX_NAME || 'shega_listings').trim();
}

function buildSearchHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const apiKey = (process.env.SEARCH_API_KEY || '').trim();
  const username = (process.env.SEARCH_USERNAME || '').trim();
  const password = (process.env.SEARCH_PASSWORD || '').trim();

  if (apiKey) {
    headers.Authorization = `ApiKey ${apiKey}`;
  } else if (username && password) {
    const encoded = Buffer.from(`${username}:${password}`).toString('base64');
    headers.Authorization = `Basic ${encoded}`;
  }

  return headers;
}

function mapPropertyToSearchDocument(property) {
  const coords = property?.geoLocation?.coordinates;
  const hasGeo = Array.isArray(coords) && coords.length === 2;

  return {
    propertyId: String(property._id),
    title: property.title,
    description: property.description,
    propertyType: property.propertyType,
    listingType: property.listingType,
    status: property.status,
    verificationStatus: property.verificationStatus,
    price: Number(property.price || 0),
    area: Number(property.area || 0),
    bedrooms: Number(property.bedrooms || 0),
    bathrooms: Number(property.bathrooms || 0),
    city: property.address?.city || '',
    street: property.address?.street || '',
    country: property.address?.country || 'Ethiopia',
    isFeatured: Boolean(property.isFeatured),
    views: Number(property.views || 0),
    listedAt: property.listedAt,
    lastActiveAt: property.lastActiveAt,
    expiresAt: property.expiresAt,
    images: Array.isArray(property.images) ? property.images.map((img) => (typeof img === 'string' ? img : img?.url)).filter(Boolean) : [],
    location: hasGeo
      ? { lat: Number(coords[1]), lon: Number(coords[0]) }
      : null
  };
}

async function searchRequest(path, method, body) {
  const baseUrl = getSearchBaseUrl();
  if (!baseUrl) {
    throw new Error('SEARCH_ENGINE_URL is required when SEARCH_SYNC_ENABLED=true');
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: buildSearchHeaders(),
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Search engine request failed (${response.status}): ${text}`);
  }

  return response;
}

async function searchListingsFromIndex({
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
  radiusKm = 10,
  sortBy = 'featured',
  limit = 40,
  skip = 0
}) {
  if (!isSearchSyncEnabled()) {
    throw new Error('Search sync is not enabled');
  }

  const index = getSearchIndexName();
  const filters = [];

  if (listingType) filters.push({ term: { listingType } });
  if (propertyType) filters.push({ term: { propertyType } });
  if (city) filters.push({ term: { city } });
  if (verifiedOnly) filters.push({ term: { verificationStatus: 'verified' } });
  filters.push({ terms: { status: ['available', 'pending', 'sold', 'rented'] } });

  if (minPrice || maxPrice) {
    const priceRange = {};
    if (minPrice !== undefined) priceRange.gte = Number(minPrice);
    if (maxPrice !== undefined) priceRange.lte = Number(maxPrice);
    filters.push({ range: { price: priceRange } });
  }

  if (bedrooms !== undefined) {
    filters.push({ range: { bedrooms: { gte: Number(bedrooms) } } });
  }

  if (lat !== undefined && lng !== undefined) {
    filters.push({
      geo_distance: {
        distance: `${Number(radiusKm)}km`,
        location: { lat: Number(lat), lon: Number(lng) }
      }
    });
  }

  const must = [];
  if (q) {
    must.push({
      multi_match: {
        query: q,
        fields: ['title^3', 'description^2', 'street', 'city']
      }
    });
  }

  let sort = [{ listedAt: { order: 'desc' } }];
  if (sortBy === 'price_asc') sort = [{ price: { order: 'asc' } }];
  if (sortBy === 'price_desc') sort = [{ price: { order: 'desc' } }];
  if (sortBy === 'views') sort = [{ views: { order: 'desc' } }];
  if (sortBy === 'featured') sort = [{ isFeatured: { order: 'desc' } }, { listedAt: { order: 'desc' } }];

  const query = {
    from: Number(skip) || 0,
    size: Math.min(Number(limit) || 40, 100),
    sort,
    query: {
      bool: {
        filter: filters,
        must
      }
    }
  };

  const response = await searchRequest(`/${index}/_search`, 'POST', query);
  const data = await response.json();
  const hits = data?.hits?.hits || [];

  return {
    total: Number(data?.hits?.total?.value || 0),
    propertyIds: hits.map((hit) => String(hit?._source?.propertyId || hit?._id)).filter(Boolean)
  };
}

async function ensureSearchIndex() {
  if (!isSearchSyncEnabled()) return;

  const index = getSearchIndexName();
  const mapping = {
    mappings: {
      properties: {
        propertyId: { type: 'keyword' },
        title: { type: 'text' },
        description: { type: 'text' },
        propertyType: { type: 'keyword' },
        listingType: { type: 'keyword' },
        status: { type: 'keyword' },
        verificationStatus: { type: 'keyword' },
        price: { type: 'double' },
        area: { type: 'double' },
        bedrooms: { type: 'integer' },
        bathrooms: { type: 'integer' },
        city: { type: 'keyword' },
        street: { type: 'text' },
        country: { type: 'keyword' },
        isFeatured: { type: 'boolean' },
        views: { type: 'integer' },
        listedAt: { type: 'date' },
        lastActiveAt: { type: 'date' },
        expiresAt: { type: 'date' },
        images: { type: 'keyword' },
        location: { type: 'geo_point' }
      }
    }
  };

  try {
    await searchRequest(`/${index}`, 'PUT', mapping);
    console.log(`[search-sync] ensured index ${index}`);
  } catch (error) {
    if (error.message.includes('resource_already_exists_exception')) {
      return;
    }
    throw error;
  }
}

async function upsertPropertyToSearch(propertyId) {
  if (!propertyId || !isSearchSyncEnabled()) return;

  const property = await Property.findById(propertyId).lean();
  if (!property) return;

  const index = getSearchIndexName();
  const doc = mapPropertyToSearchDocument(property);
  await searchRequest(`/${index}/_doc/${propertyId}`, 'PUT', doc);
  console.log(`[search-sync] upsert property ${propertyId}`);
}

async function removePropertyFromSearch(propertyId) {
  if (!propertyId || !isSearchSyncEnabled()) return;

  const index = getSearchIndexName();
  try {
    await searchRequest(`/${index}/_doc/${propertyId}`, 'DELETE');
    console.log(`[search-sync] remove property ${propertyId}`);
  } catch (error) {
    if (error.message.includes('404')) {
      return;
    }
    throw error;
  }
}

module.exports = {
  upsertPropertyToSearch,
  removePropertyFromSearch,
  isSearchSyncEnabled,
  ensureSearchIndex,
  searchListingsFromIndex
};
