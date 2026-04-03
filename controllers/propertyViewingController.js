const PropertyViewing = require('../models/PropertyViewing');

function canAccessViewing(viewing, req) {
  if (req.authType === 'api_key') return true;
  if (!req.user) return false;
  if (req.user.roles.includes('admin')) return true;

  const userId = String(req.user.userId);
  return String(viewing.requesterUserId || '') === userId || String(viewing.hostUserId || '') === userId;
}

exports.scheduleViewing = async (req, res) => {
  try {
    const payload = { ...req.body };

    if (req.authType === 'user') {
      payload.requesterUserId = payload.requesterUserId || req.user.userId;
    }

    const viewing = await PropertyViewing.create(payload);
    return res.status(201).json(viewing);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getViewings = async (req, res) => {
  try {
    const {
      propertyId,
      customerId,
      leadId,
      agentId,
      status,
      from,
      to,
      limit = 50,
      skip = 0
    } = req.query;

    const filter = {};
    if (propertyId) filter.propertyId = propertyId;
    if (customerId) filter.customerId = customerId;
    if (leadId) filter.leadId = leadId;
    if (agentId) filter.agentId = agentId;
    if (status) filter.status = status;

    if (from || to) {
      filter.scheduledAt = {};
      if (from) filter.scheduledAt.$gte = new Date(from);
      if (to) filter.scheduledAt.$lte = new Date(to);
    }

    if (req.authType === 'user' && !req.user.roles.includes('admin')) {
      filter.$or = [
        { requesterUserId: req.user.userId },
        { hostUserId: req.user.userId }
      ];
    }

    const viewings = await PropertyViewing.find(filter)
      .populate('propertyId', 'title listingType price status verificationStatus')
      .populate('customerId', 'firstName lastName email phone')
      .populate('agentId', 'firstName lastName email phone')
      .populate('requesterUserId', 'firstName lastName phone roles')
      .populate('hostUserId', 'firstName lastName phone roles')
      .sort({ scheduledAt: 1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await PropertyViewing.countDocuments(filter);

    return res.json({
      viewings,
      total,
      limit: Number(limit),
      skip: Number(skip)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getViewingById = async (req, res) => {
  try {
    const viewing = await PropertyViewing.findById(req.params.id)
      .populate('propertyId', 'title listingType price status verificationStatus')
      .populate('customerId', 'firstName lastName email phone')
      .populate('agentId', 'firstName lastName email phone')
      .populate('requesterUserId', 'firstName lastName phone roles')
      .populate('hostUserId', 'firstName lastName phone roles')
      .lean();

    if (!viewing) {
      return res.status(404).json({ error: 'Viewing not found' });
    }

    if (!canAccessViewing(viewing, req)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    return res.json(viewing);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.updateViewing = async (req, res) => {
  try {
    const existing = await PropertyViewing.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Viewing not found' });
    }

    if (!canAccessViewing(existing, req)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const viewing = await PropertyViewing.findByIdAndUpdate(req.params.id, req.body, { new: true });

    if (!viewing) {
      return res.status(404).json({ error: 'Viewing not found' });
    }

    return res.json(viewing);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.completeViewing = async (req, res) => {
  try {
    const { feedback, rating } = req.body;

    const existing = await PropertyViewing.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Viewing not found' });
    }

    if (!canAccessViewing(existing, req)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const viewing = await PropertyViewing.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: 'completed',
          completedAt: new Date(),
          feedback,
          rating
        }
      },
      { new: true }
    );

    if (!viewing) {
      return res.status(404).json({ error: 'Viewing not found' });
    }

    return res.json(viewing);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
