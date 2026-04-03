const VerificationRequest = require('../models/VerificationRequest');
const Property = require('../models/Property');

exports.createVerificationRequest = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (req.authType === 'user' && req.user?.userId) {
      payload.submittedByUserId = req.user.userId;
    }

    const verificationRequest = await VerificationRequest.create(payload);

    if (verificationRequest.requestType === 'listing' && verificationRequest.propertyId) {
      await Property.findByIdAndUpdate(
        verificationRequest.propertyId,
        { $set: { verificationStatus: 'pending' } }
      );
    }

    return res.status(201).json(verificationRequest);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getVerificationRequests = async (req, res) => {
  try {
    const { requestType, status, propertyId, userId, agentId, limit = 50, skip = 0 } = req.query;

    const filter = {};
    if (requestType) filter.requestType = requestType;
    if (status) filter.status = status;
    if (propertyId) filter.propertyId = propertyId;
    if (userId) filter.userId = userId;
    if (agentId) filter.agentId = agentId;

    const requests = await VerificationRequest.find(filter)
      .populate('propertyId', 'title listingType status verificationStatus')
      .populate('userId', 'firstName lastName email phone')
      .populate('agentId', 'firstName lastName email phone')
      .populate('submittedByUserId', 'firstName lastName phone')
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await VerificationRequest.countDocuments(filter);

    return res.json({
      requests,
      total,
      limit: Number(limit),
      skip: Number(skip)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getVerificationRequestById = async (req, res) => {
  try {
    const request = await VerificationRequest.findById(req.params.id)
      .populate('propertyId', 'title listingType status verificationStatus')
      .populate('userId', 'firstName lastName email phone')
      .populate('agentId', 'firstName lastName email phone')
      .populate('submittedByUserId', 'firstName lastName phone')
      .lean();

    if (!request) {
      return res.status(404).json({ error: 'Verification request not found' });
    }

    return res.json(request);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.updateVerificationStatus = async (req, res) => {
  try {
    const { status, reviewedBy, rejectionReason, notes } = req.body;

    const request = await VerificationRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: 'Verification request not found' });
    }

    request.status = status || request.status;
    request.reviewedBy = reviewedBy || request.reviewedBy;
    request.rejectionReason = rejectionReason || request.rejectionReason;
    if (notes !== undefined) {
      request.notes = notes;
    }

    if (status) {
      request.reviewedAt = new Date();
    }

    await request.save();

    if (request.requestType === 'listing' && request.propertyId) {
      if (request.status === 'approved') {
        await Property.findByIdAndUpdate(request.propertyId, {
          $set: {
            verificationStatus: 'verified',
            verifiedAt: new Date(),
            verificationNotes: request.notes
          }
        });
      }

      if (request.status === 'rejected') {
        await Property.findByIdAndUpdate(request.propertyId, {
          $set: {
            verificationStatus: 'rejected',
            verificationNotes: request.rejectionReason || request.notes
          }
        });
      }

      if (request.status === 'pending' || request.status === 'needs_info') {
        await Property.findByIdAndUpdate(request.propertyId, {
          $set: {
            verificationStatus: 'pending',
            verificationNotes: request.notes
          }
        });
      }
    }

    return res.json(request);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
