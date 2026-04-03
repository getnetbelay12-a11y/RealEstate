const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');

exports.createInquiry = async (req, res) => {
  try {
    const inquiry = await Inquiry.create(req.body);
    
    if (inquiry.propertyId) {
      await Property.updateOne(
        { _id: inquiry.propertyId },
        { $inc: { inquiryCount: 1 } }
      );
    }

    res.status(201).json(inquiry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAllInquiries = async (req, res) => {
  try {
    const { status, inquiryType, assignedTo, limit = 50, skip = 0 } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (inquiryType) filter.inquiryType = inquiryType;
    if (assignedTo) filter.assignedTo = assignedTo;

    const inquiries = await Inquiry.find(filter)
      .populate('propertyId', 'title price address')
      .populate('assignedTo', 'firstName lastName phone email')
      .populate('customerId', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await Inquiry.countDocuments(filter);

    res.json({ inquiries, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getInquiryById = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id)
      .populate('propertyId')
      .populate('assignedTo', 'firstName lastName phone email')
      .populate('customerId')
      .lean();
    
    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    res.json(inquiry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateInquiry = async (req, res) => {
  try {
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    res.json(inquiry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.assignInquiry = async (req, res) => {
  try {
    const { agentId } = req.body;
    
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { $set: { assignedTo: agentId } },
      { new: true }
    ).populate('assignedTo', 'firstName lastName phone email');
    
    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    
    res.json(inquiry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.addNoteToInquiry = async (req, res) => {
  try {
    const { note } = req.body;
    
    if (!note) {
      return res.status(400).json({ error: 'Note is required' });
    }

    const inquiry = await Inquiry.findById(req.params.id);
    
    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    const notes = inquiry.notes || '';
    inquiry.notes = notes + `\n[${new Date().toISOString()}] ${note}`;
    
    await inquiry.save();
    
    res.json(inquiry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
