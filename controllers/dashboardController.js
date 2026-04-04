const Agent = require('../models/Agent');
const Property = require('../models/Property');
const Lead = require('../models/Lead');
const Inquiry = require('../models/Inquiry');
const Transaction = require('../models/Transaction');

exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalProperties,
      activeProperties,
      totalLeads,
      newLeads,
      totalInquiries,
      pendingInquiries,
      activeTransactions,
      completedTransactions
    ] = await Promise.all([
      Property.countDocuments(),
      Property.countDocuments({ status: 'available' }),
      Lead.countDocuments(),
      Lead.countDocuments({ status: 'new' }),
      Inquiry.countDocuments(),
      Inquiry.countDocuments({ status: 'new' }),
      Transaction.countDocuments({ status: { $in: ['pending', 'negotiation', 'documenting'] } }),
      Transaction.countDocuments({ status: 'completed' })
    ]);

    const completedDeals = await Transaction.find({ status: 'completed' }).lean();
    const totalSales = completedDeals.reduce((sum, t) => sum + (t.agreedPrice || 0), 0);
    const totalCommissions = completedDeals.reduce((sum, t) => {
      const rate = t.commissionRate || 2;
      return sum + (t.agreedPrice * rate / 100);
    }, 0);

    res.json({
      totalProperties,
      activeProperties,
      totalLeads,
      newLeads,
      totalInquiries,
      pendingInquiries,
      activeTransactions,
      completedTransactions,
      totalSales,
      totalCommissions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAgentStats = async (req, res) => {
  try {
    const { agentId } = req.params;

    if (req.authType === 'user') {
      const userRoles = req.user?.roles || [];
      const isAdmin = userRoles.includes('admin');
      const isAgent = userRoles.includes('agent');

      if (!isAdmin) {
        if (!isAgent) {
          return res.status(403).json({ error: 'Forbidden' });
        }

        if (String(req.user.userId) !== String(agentId)) {
          return res.status(403).json({ error: 'Agents can only view their own stats' });
        }
      }
    }

    const [
      activeListings,
      leads,
      inquiries,
      transactions
    ] = await Promise.all([
      Property.countDocuments({ agentId, status: 'available' }),
      Lead.countDocuments({ assignedTo: agentId }),
      Inquiry.countDocuments({ assignedTo: agentId }),
      Transaction.countDocuments({ agentId, status: 'completed' })
    ]);

    const completedDeals = await Transaction.find({ agentId, status: 'completed' }).lean();
    const totalSales = completedDeals.reduce((sum, t) => sum + (t.agreedPrice || 0), 0);
    const totalCommissions = completedDeals.reduce((sum, t) => sum + (t.commission || 0), 0);

    res.json({
      agentId,
      activeListings,
      leads,
      inquiries,
      completedDeals: transactions,
      totalSales,
      totalCommissions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getRecentActivity = async (req, res) => {
  try {
    const limit = 20;

    const [recentLeads, recentInquiries, recentTransactions] = await Promise.all([
      Lead.find().sort({ createdAt: -1 }).limit(5).lean(),
      Inquiry.find().sort({ createdAt: -1 }).limit(5).lean(),
      Transaction.find().sort({ createdAt: -1 }).limit(5)
        .populate('propertyId', 'title')
        .populate('buyerId', 'firstName lastName')
        .lean()
    ]);

    const activities = [];

    recentLeads.forEach(lead => {
      activities.push({
        type: 'lead',
        action: 'new_lead',
        title: `New lead: ${lead.name}`,
        description: `Interest: ${lead.interestType} | Phone: ${lead.phone}`,
        timestamp: lead.createdAt,
        icon: '👤'
      });
    });

    recentInquiries.forEach(inquiry => {
      activities.push({
        type: 'inquiry',
        action: 'new_inquiry',
        title: `Inquiry from ${inquiry.name}`,
        description: inquiry.inquiryType,
        timestamp: inquiry.createdAt,
        icon: '💬'
      });
    });

    recentTransactions.forEach(txn => {
      activities.push({
        type: 'transaction',
        action: txn.status,
        title: `${txn.transactionType} - ${txn.propertyId?.title || 'Property'}`,
        description: `ETB ${txn.agreedPrice?.toLocaleString()} | ${txn.status}`,
        timestamp: txn.createdAt,
        icon: '💰'
      });
    });

    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({ activities: activities.slice(0, limit) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPerformance = async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate = new Date();
    if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === 'year') {
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    const transactions = await Transaction.find({
      status: 'completed',
      completedAt: { $gte: startDate }
    }).populate('agentId', 'firstName lastName').lean();

    const agentPerformance = {};

    transactions.forEach(txn => {
      const agentKey = txn.agentId?._id?.toString() || 'unassigned';
      if (!agentPerformance[agentKey]) {
        agentPerformance[agentKey] = {
          agent: txn.agentId ? `${txn.agentId.firstName} ${txn.agentId.lastName}` : 'Unassigned',
          deals: 0,
          totalSales: 0,
          totalCommission: 0
        };
      }
      agentPerformance[agentKey].deals += 1;
      agentPerformance[agentKey].totalSales += txn.agreedPrice || 0;
      agentPerformance[agentKey].totalCommission += txn.commission || 0;
    });

    const topAgents = Object.values(agentPerformance)
      .sort((a, b) => b.totalCommission - a.totalCommission)
      .slice(0, 10);

    const totalSales = transactions.reduce((sum, t) => sum + (t.agreedPrice || 0), 0);
    const totalCommission = transactions.reduce((sum, t) => sum + (t.commission || 0), 0);

    res.json({
      period,
      startDate,
      summary: {
        totalDeals: transactions.length,
        totalSales,
        totalCommission,
        averageDealSize: transactions.length > 0 ? totalSales / transactions.length : 0
      },
      topAgents
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPropertyStats = async (req, res) => {
  try {
    const { propertyId } = req.params;

    const property = await Property.findById(propertyId).lean();
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    const inquiries = await Inquiry.countDocuments({ propertyId });
    const transactions = await Transaction.countDocuments({ propertyId });

    res.json({
      propertyId,
      views: property.views || 0,
      inquiries,
      transactions,
      daysListed: Math.floor((Date.now() - new Date(property.listedAt)) / (1000 * 60 * 60 * 24))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
