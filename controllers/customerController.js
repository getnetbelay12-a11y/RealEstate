const Customer = require('../models/Customer');

exports.createCustomer = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, preferredLanguage, amharicName, telegramChatId, customerType } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'email is required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await Customer.findOne({ email: normalizedEmail }).lean();

    const update = {
      firstName: firstName?.trim() || 'Customer',
      lastName: lastName?.trim() || '',
      email: normalizedEmail,
      phone,
      preferredLanguage: preferredLanguage || 'en',
      amharicName: amharicName || null,
      customerType: customerType || 'buyer'
    };

    if (telegramChatId) {
      update.telegramChatId = String(telegramChatId);
    }

    const customer = await Customer.findOneAndUpdate(
      { email: normalizedEmail },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(existing ? 200 : 201).json(customer);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getAllCustomers = async (req, res) => {
  try {
    const { customerType, status, limit = 50, skip = 0 } = req.query;
    
    const filter = {};
    if (customerType) filter.customerType = customerType;
    if (status) filter.status = status;

    const customers = await Customer.find(filter)
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await Customer.countDocuments(filter);

    res.json({ customers, total, limit: Number(limit), skip: Number(skip) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id).lean();
    
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    res.json(customer);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    res.json(customer);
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

    const customer = await Customer.findOneAndUpdate(
      { email: String(email).toLowerCase().trim() },
      { $set: { telegramChatId: String(telegramChatId) } },
      { new: true }
    );

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    res.json({ message: 'Telegram linked', customer });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
