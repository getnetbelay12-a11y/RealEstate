const ListingReport = require('../models/ListingReport');

exports.createReport = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (req.authType === 'user' && req.user?.userId) {
      payload.reporterUserId = req.user.userId;
    }

    const report = await ListingReport.create(payload);
    return res.status(201).json(report);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const { status, reason, propertyId, assignedTo, limit = 50, skip = 0 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (reason) filter.reason = reason;
    if (propertyId) filter.propertyId = propertyId;
    if (assignedTo) filter.assignedTo = assignedTo;

    const reports = await ListingReport.find(filter)
      .populate('propertyId', 'title listingType price status verificationStatus')
      .populate('assignedTo', 'firstName lastName email phone')
      .populate('reporterUserId', 'phone firstName lastName')
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await ListingReport.countDocuments(filter);

    return res.json({
      reports,
      total,
      limit: Number(limit),
      skip: Number(skip)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getReportById = async (req, res) => {
  try {
    const report = await ListingReport.findById(req.params.id)
      .populate('propertyId', 'title listingType price status verificationStatus')
      .populate('assignedTo', 'firstName lastName email phone')
      .populate('reporterUserId', 'phone firstName lastName')
      .lean();

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    return res.json(report);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.updateReportStatus = async (req, res) => {
  try {
    const updates = { ...req.body };

    if (updates.status === 'resolved' || updates.status === 'dismissed') {
      updates.resolvedAt = new Date();
    }

    const report = await ListingReport.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    return res.json(report);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
