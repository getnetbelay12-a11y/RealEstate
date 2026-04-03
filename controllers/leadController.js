const Lead = require('../models/Lead');

exports.createLead = async (req, res) => {
  try {
    const lead = await Lead.create(req.body);
    res.status(201).json(lead);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAllLeads = async (req, res) => {
  try {
    const { status, interestType, assignedTo, source, limit = 50, skip = 0 } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (interestType) filter.interestType = interestType;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (source) filter.source = source;

    const leads = await Lead.find(filter)
      .populate('assignedTo', 'firstName lastName phone email')
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await Lead.countDocuments(filter);

    res.json({ leads, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getLeadById = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedTo', 'firstName lastName phone email')
      .lean();
    
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    res.json(lead);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateLead = async (req, res) => {
  try {
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    res.json(lead);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.assignLead = async (req, res) => {
  try {
    const { agentId } = req.body;
    
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { $set: { assignedTo: agentId } },
      { new: true }
    ).populate('assignedTo', 'firstName lastName phone email');
    
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    res.json(lead);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.convertToCustomer = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id).lean();
    
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    const Customer = require('../models/Customer');
    
    const customer = await Customer.findOneAndUpdate(
      { email: lead.email },
      {
        $set: {
          firstName: lead.name.split(' ')[0] || lead.name,
          lastName: lead.name.split(' ').slice(1).join(' ') || '',
          email: lead.email,
          phone: lead.phone,
          telegramChatId: lead.telegramChatId,
          source: 'lead_conversion'
        }
      },
      { new: true, upsert: true }
    );

    await Lead.findByIdAndUpdate(req.params.id, {
      $set: {
        status: 'converted',
        convertedToCustomer: customer._id
      }
    });

    res.json({ message: 'Lead converted to customer', customer });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
