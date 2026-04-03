const ChatConversation = require('../models/ChatConversation');
const ChatMessage = require('../models/ChatMessage');
const {
  toObjectId,
  getConversationForUser,
  sendMessageInConversation,
  markConversationReadForUser
} = require('../services/chatMessageService');
const {
  emitUnreadCounter,
  emitUnreadCountersForParticipants,
  emitConversationMessage,
  emitConversationUpdate,
  emitDirectMessageToParticipants
} = require('../services/chatRealtimeService');

exports.createConversation = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { participantId, propertyId } = req.body;

    const recipientId = toObjectId(participantId, 'participantId');
    if (String(recipientId) === String(userId)) {
      return res.status(400).json({ error: 'participantId must be different from the current user' });
    }

    const participants = [String(userId), String(recipientId)].sort();
    const filter = {
      participants: { $all: participants, $size: 2 },
      propertyId: propertyId || { $exists: false },
      status: 'active'
    };

    if (!propertyId) {
      filter.$or = [{ propertyId: null }, { propertyId: { $exists: false } }];
      delete filter.propertyId;
    }

    let conversation = await ChatConversation.findOne(filter);

    if (!conversation) {
      conversation = await ChatConversation.create({
        participants,
        propertyId: propertyId || undefined,
        createdBy: userId,
        lastMessageAt: new Date()
      });
    }

    const populated = await ChatConversation.findById(conversation._id)
      .populate('participants', 'phone firstName lastName roles')
      .populate('propertyId', 'title listingType price status')
      .lean();

    return res.status(201).json(populated);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { propertyId, status = 'active', limit = 30, skip = 0 } = req.query;

    const filter = {
      participants: userId
    };

    if (status) filter.status = status;
    if (propertyId) filter.propertyId = propertyId;

    const parsedLimit = Math.min(Number(limit) || 30, 100);
    const parsedSkip = Number(skip) || 0;

    const conversations = await ChatConversation.find(filter)
      .populate('participants', 'phone firstName lastName roles')
      .populate('propertyId', 'title listingType price status')
      .sort({ lastMessageAt: -1 })
      .skip(parsedSkip)
      .limit(parsedLimit)
      .lean();

    const unreadCounts = await Promise.all(
      conversations.map(async (conversation) => {
        const unread = await ChatMessage.countDocuments({
          conversationId: conversation._id,
          senderId: { $ne: userId },
          readBy: { $ne: userId }
        });
        return unread;
      })
    );

    const result = conversations.map((conversation, index) => ({
      ...conversation,
      unreadCount: unreadCounts[index]
    }));

    const total = await ChatConversation.countDocuments(filter);

    return res.json({
      conversations: result,
      total,
      limit: parsedLimit,
      skip: parsedSkip
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 50, skip = 0 } = req.query;

    const conversation = await getConversationForUser(req.params.id, userId);

    const parsedLimit = Math.min(Number(limit) || 50, 200);
    const parsedSkip = Number(skip) || 0;

    const messages = await ChatMessage.find({ conversationId: conversation._id })
      .populate('senderId', 'phone firstName lastName roles')
      .sort({ createdAt: -1 })
      .skip(parsedSkip)
      .limit(parsedLimit)
      .lean();

    return res.json({
      messages: messages.reverse(),
      limit: parsedLimit,
      skip: parsedSkip
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { text } = req.body;
    const { conversation, message } = await sendMessageInConversation({
      conversationId: req.params.id,
      senderId: userId,
      text
    });

    const participantIds = conversation.participants.map((participantId) => String(participantId));

    emitConversationMessage({
      conversationId: conversation._id,
      message
    });

    emitDirectMessageToParticipants({
      participantIds,
      conversationId: conversation._id,
      message
    });

    emitConversationUpdate({
      participantIds,
      conversationId: conversation._id,
      lastMessage: conversation.lastMessage,
      lastMessageAt: conversation.lastMessageAt,
      lastMessageBy: conversation.lastMessageBy
    });

    await emitUnreadCountersForParticipants({
      participants: participantIds,
      conversationId: conversation._id
    });

    return res.status(201).json(message);
  } catch (error) {
    const statusCode = error.statusCode || 400;
    return res.status(statusCode).json({ error: error.message });
  }
};

exports.markConversationRead = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { conversation, updatedCount } = await markConversationReadForUser({
      conversationId: req.params.id,
      userId
    });

    await emitUnreadCounter({
      userId,
      conversationId: conversation._id
    });

    return res.json({
      message: 'Conversation marked as read',
      updatedCount
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;
    return res.status(statusCode).json({ error: error.message });
  }
};
