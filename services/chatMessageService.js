const mongoose = require('mongoose');
const ChatConversation = require('../models/ChatConversation');
const ChatMessage = require('../models/ChatMessage');

function makeError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function toObjectId(value, fieldName) {
  if (!value || !mongoose.Types.ObjectId.isValid(value)) {
    throw makeError(`${fieldName} is invalid`, 400);
  }

  return new mongoose.Types.ObjectId(value);
}

function isParticipant(conversation, userId) {
  return conversation.participants.some((participantId) => String(participantId) === String(userId));
}

async function getConversationForUser(conversationId, userId) {
  const normalizedConversationId = toObjectId(conversationId, 'conversationId');
  const conversation = await ChatConversation.findById(normalizedConversationId);

  if (!conversation || !isParticipant(conversation, userId)) {
    throw makeError('Conversation not found', 404);
  }

  return conversation;
}

async function sendMessageInConversation({ conversationId, senderId, text }) {
  const conversation = await getConversationForUser(conversationId, senderId);
  const trimmedText = String(text || '').trim();

  if (!trimmedText) {
    throw makeError('Message text is required', 400);
  }

  const message = await ChatMessage.create({
    conversationId: conversation._id,
    senderId,
    text: trimmedText,
    readBy: [senderId]
  });

  conversation.lastMessage = message.text;
  conversation.lastMessageAt = message.createdAt;
  conversation.lastMessageBy = senderId;
  await conversation.save();

  const populatedMessage = await ChatMessage.findById(message._id)
    .populate('senderId', 'phone firstName lastName roles')
    .lean();

  return {
    conversation,
    message: populatedMessage
  };
}

async function markConversationReadForUser({ conversationId, userId }) {
  const conversation = await getConversationForUser(conversationId, userId);

  const result = await ChatMessage.updateMany(
    {
      conversationId: conversation._id,
      senderId: { $ne: userId },
      readBy: { $ne: userId }
    },
    { $push: { readBy: userId } }
  );

  return {
    conversation,
    updatedCount: result.modifiedCount || 0
  };
}

module.exports = {
  makeError,
  toObjectId,
  isParticipant,
  getConversationForUser,
  sendMessageInConversation,
  markConversationReadForUser
};
