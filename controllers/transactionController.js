const Transaction = require('../models/Transaction');
const Property = require('../models/Property');

exports.createTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.create(req.body);
    
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getAllTransactions = async (req, res) => {
  try {
    const { status, transactionType, agentId, buyerId, sellerId, limit = 50, skip = 0 } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (transactionType) filter.transactionType = transactionType;
    if (agentId) filter.agentId = agentId;
    if (buyerId) filter.buyerId = buyerId;
    if (sellerId) filter.sellerId = sellerId;

    const transactions = await Transaction.find(filter)
      .populate('propertyId', 'title price address')
      .populate('buyerId', 'firstName lastName email phone')
      .populate('sellerId', 'firstName lastName email phone')
      .populate('agentId', 'firstName lastName phone email')
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await Transaction.countDocuments(filter);

    res.json({ transactions, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('propertyId')
      .populate('buyerId')
      .populate('sellerId')
      .populate('agentId')
      .lean();
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    
    const updateData = { status };
    if (notes) updateData.notes = notes;
    if (status === 'completed') updateData.completedAt = new Date();

    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true }
    ).populate('propertyId buyerId sellerId agentId');
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (status === 'completed' && transaction.propertyId) {
      await Property.updateOne(
        { _id: transaction.propertyId._id },
        { $set: { status: transaction.transactionType === 'rent' ? 'rented' : 'sold' } }
      );
    }
    
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.recordPayment = async (req, res) => {
  try {
    const { amount, paymentType, notes, paidBy } = req.body;
    
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    const payment = {
      amount,
      paymentType: paymentType || 'partial',
      paidBy,
      notes,
      paidAt: new Date()
    };

    transaction.payments = transaction.payments || [];
    transaction.payments.push(payment);

    const totalPaid = transaction.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    
    if (totalPaid >= transaction.agreedPrice) {
      transaction.status = 'completed';
      transaction.completedAt = new Date();

      if (transaction.propertyId) {
        await Property.updateOne(
          { _id: transaction.propertyId },
          { $set: { status: transaction.transactionType === 'rent' ? 'rented' : 'sold' } }
        );
      }
    }

    await transaction.save();
    
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getCommissions = async (req, res) => {
  try {
    const { agentId, startDate, endDate } = req.query;
    
    const filter = { status: 'completed' };
    if (agentId) filter.agentId = agentId;
    
    if (startDate || endDate) {
      filter.completedAt = {};
      if (startDate) filter.completedAt.$gte = new Date(startDate);
      if (endDate) filter.completedAt.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(filter)
      .populate('agentId', 'firstName lastName')
      .populate('propertyId', 'title')
      .lean();

    const commissions = transactions.map(t => ({
      transactionId: t._id,
      agent: t.agentId ? `${t.agentId.firstName} ${t.agentId.lastName}` : 'Unassigned',
      property: t.propertyId?.title || 'N/A',
      agreedPrice: t.agreedPrice,
      commission: t.commission || (t.agreedPrice * (t.commissionRate || 2) / 100),
      commissionRate: t.commissionRate || 2,
      completedAt: t.completedAt
    }));

    const totalCommission = commissions.reduce((sum, c) => sum + c.commission, 0);

    res.json({
      commissions,
      summary: {
        totalTransactions: commissions.length,
        totalCommission
      }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.calculateCommission = async (req, res) => {
  try {
    const { agreedPrice, commissionRate = 2, transactionType = 'sale' } = req.body;

    let commission = 0;
    
    if (transactionType === 'sale') {
      commission = agreedPrice * (commissionRate / 100);
    } else if (transactionType === 'rent') {
      commission = agreedPrice * (commissionRate / 100);
    } else if (transactionType === 'lease') {
      commission = agreedPrice * 0.5;
    }

    res.json({
      agreedPrice,
      commissionRate,
      transactionType,
      commission: Math.round(commission * 100) / 100,
      netToSeller: transactionType === 'sale' ? agreedPrice - commission : null
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
