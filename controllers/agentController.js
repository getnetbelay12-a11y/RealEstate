const Agent = require('../models/Agent');

exports.createAgent = async (req, res) => {
  try {
    const agent = await Agent.create(req.body);
    res.status(201).json(agent);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAllAgents = async (req, res) => {
  try {
    const { status, specialization, limit = 50, skip = 0 } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (specialization) filter.specialization = specialization;

    const agents = await Agent.find(filter)
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await Agent.countDocuments(filter);

    res.json({ agents, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAgentById = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id).lean();
    
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    
    res.json(agent);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateAgent = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    
    res.json(agent);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.linkTelegram = async (req, res) => {
  try {
    const { email, telegramChatId } = req.body;
    
    if (!email || !telegramChatId) {
      return res.status(400).json({ error: 'email and telegramChatId are required' });
    }

    const agent = await Agent.findOneAndUpdate(
      { email: String(email).toLowerCase().trim() },
      { $set: { telegramChatId: String(telegramChatId) } },
      { new: true }
    );

    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    res.json({ message: 'Telegram linked', agent });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAgentPerformance = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id).lean();
    
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const Property = require('../models/Property');
    const Lead = require('../models/Lead');
    const Transaction = require('../models/Transaction');

    const [activeListings, assignedLeads, completedTransactions] = await Promise.all([
      Property.countDocuments({ agentId: agent._id, status: 'available' }),
      Lead.countDocuments({ assignedTo: agent._id }),
      Transaction.countDocuments({ agentId: agent._id, status: 'completed' })
    ]);

    const transactions = await Transaction.find({ agentId: agent._id, status: 'completed' }).lean();
    
    const totalSales = transactions.reduce((sum, t) => sum + (t.agreedPrice || 0), 0);
    const totalCommission = transactions.reduce((sum, t) => sum + (t.commission || 0), 0);

    res.json({
      agent: {
        id: agent._id,
        name: `${agent.firstName} ${agent.lastName}`,
        email: agent.email,
        phone: agent.phone
      },
      performance: {
        activeListings,
        assignedLeads,
        completedDeals: completedTransactions,
        totalSales,
        totalCommission,
        averageDealSize: completedTransactions > 0 ? totalSales / completedTransactions : 0
      }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
