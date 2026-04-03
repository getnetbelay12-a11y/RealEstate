const ListingReport = require('../models/ListingReport');
const VerificationRequest = require('../models/VerificationRequest');
const Property = require('../models/Property');

exports.getModerationQueue = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const parsedLimit = Math.min(Number(limit) || 50, 200);

    const [reports, verifications] = await Promise.all([
      ListingReport.find({ status: { $in: ['new', 'under_review'] } })
        .populate('propertyId', 'title listingType price status verificationStatus')
        .sort({ createdAt: -1 })
        .limit(parsedLimit)
        .lean(),
      VerificationRequest.find({ status: { $in: ['pending', 'needs_info'] } })
        .populate('propertyId', 'title listingType status verificationStatus')
        .populate('userId', 'firstName lastName phone')
        .populate('agentId', 'firstName lastName phone')
        .sort({ createdAt: -1 })
        .limit(parsedLimit)
        .lean()
    ]);

    const items = [
      ...reports.map((report) => ({
        type: 'listing_report',
        id: report._id,
        status: report.status,
        createdAt: report.createdAt,
        reason: report.reason,
        property: report.propertyId,
        payload: report
      })),
      ...verifications.map((verification) => ({
        type: 'verification_request',
        id: verification._id,
        status: verification.status,
        createdAt: verification.createdAt,
        requestType: verification.requestType,
        property: verification.propertyId,
        payload: verification
      }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.json({
      items: items.slice(0, parsedLimit),
      counts: {
        reportsPending: reports.length,
        verificationsPending: verifications.length,
        total: reports.length + verifications.length
      }
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getModerationSummary = async (_req, res) => {
  try {
    const [
      reportsNew,
      reportsUnderReview,
      reportsResolved,
      verificationsPending,
      verificationsNeedsInfo,
      verificationsApproved,
      verificationsRejected
    ] = await Promise.all([
      ListingReport.countDocuments({ status: 'new' }),
      ListingReport.countDocuments({ status: 'under_review' }),
      ListingReport.countDocuments({ status: 'resolved' }),
      VerificationRequest.countDocuments({ status: 'pending' }),
      VerificationRequest.countDocuments({ status: 'needs_info' }),
      VerificationRequest.countDocuments({ status: 'approved' }),
      VerificationRequest.countDocuments({ status: 'rejected' })
    ]);

    return res.json({
      reports: {
        new: reportsNew,
        underReview: reportsUnderReview,
        resolved: reportsResolved
      },
      verifications: {
        pending: verificationsPending,
        needsInfo: verificationsNeedsInfo,
        approved: verificationsApproved,
        rejected: verificationsRejected
      }
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.updateReportDecision = async (req, res) => {
  try {
    const updates = { ...req.body };
    const validStatuses = ['new', 'under_review', 'resolved', 'dismissed'];

    if (updates.status && !validStatuses.includes(updates.status)) {
      return res.status(400).json({ error: 'Invalid report status' });
    }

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

exports.updateVerificationDecision = async (req, res) => {
  try {
    const { status, reviewedBy, rejectionReason, notes } = req.body;
    const validStatuses = ['pending', 'approved', 'rejected', 'needs_info'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Valid status is required' });
    }

    const verification = await VerificationRequest.findById(req.params.id);
    if (!verification) {
      return res.status(404).json({ error: 'Verification request not found' });
    }

    verification.status = status;
    verification.reviewedBy = reviewedBy || verification.reviewedBy;
    verification.rejectionReason = rejectionReason || verification.rejectionReason;
    if (notes !== undefined) {
      verification.notes = notes;
    }
    verification.reviewedAt = new Date();

    await verification.save();

    if (verification.requestType === 'listing' && verification.propertyId) {
      if (status === 'approved') {
        await Property.findByIdAndUpdate(verification.propertyId, {
          $set: {
            verificationStatus: 'verified',
            verifiedAt: new Date(),
            verificationNotes: verification.notes
          }
        });
      } else if (status === 'rejected') {
        await Property.findByIdAndUpdate(verification.propertyId, {
          $set: {
            verificationStatus: 'rejected',
            verificationNotes: verification.rejectionReason || verification.notes
          }
        });
      } else {
        await Property.findByIdAndUpdate(verification.propertyId, {
          $set: {
            verificationStatus: 'pending',
            verificationNotes: verification.notes
          }
        });
      }
    }

    return res.json(verification);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};
