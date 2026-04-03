const ChatConversation = require('../models/ChatConversation');
const ChatMessage = require('../models/ChatMessage');

let ioInstance = null;

function setChatIo(io) {
  ioInstance = io;
}

function getChatIo() {
  return ioInstance;
}

function toUserRoom(userId) {
  return `user:${userId}`;
}

function toConversationRoom(conversationId) {
  return `conversation:${conversationId}`;
}

async function countConversationUnread({ userId, conversationId }) {
  return ChatMessage.countDocuments({
    conversationId,
    senderId: { $ne: userId },
    readBy: { $ne: userId }
  });
}

async function countTotalUnread({ userId }) {
  const conversations = await ChatConversation.find({ participants: userId })
    .select('_id')
    .lean();

  if (conversations.length === 0) {
    return 0;
  }

  return ChatMessage.countDocuments({
    conversationId: { $in: conversations.map((conversation) => conversation._id) },
    senderId: { $ne: userId },
    readBy: { $ne: userId }
  });
}

async function emitUnreadCounter({ userId, conversationId = null }) {
  const io = getChatIo();
  if (!io) return;

  const payload = {
    userId: String(userId),
    totalUnread: await countTotalUnread({ userId })
  };

  if (conversationId) {
    payload.conversationId = String(conversationId);
    payload.conversationUnread = await countConversationUnread({ userId, conversationId });
  }

  io.to(toUserRoom(userId)).emit('chat:unread_counter', payload);
}

async function emitUnreadCountersForParticipants({ participants, conversationId }) {
  await Promise.all(
    participants.map((participantId) =>
      emitUnreadCounter({ userId: String(participantId), conversationId })
    )
  );
}

function emitConversationMessage({ conversationId, message }) {
  const io = getChatIo();
  if (!io) return;

  io.to(toConversationRoom(conversationId)).emit('chat:message', {
    conversationId: String(conversationId),
    message
  });
}

function emitConversationUpdate({ participantIds, conversationId, lastMessage, lastMessageAt, lastMessageBy }) {
  const io = getChatIo();
  if (!io) return;

  const payload = {
    conversationId: String(conversationId),
    lastMessage,
    lastMessageAt,
    lastMessageBy: String(lastMessageBy)
  };

  participantIds.forEach((participantId) => {
    io.to(toUserRoom(participantId)).emit('chat:conversation_updated', payload);
  });
}

function emitDirectMessageToParticipants({ participantIds, conversationId, message }) {
  const io = getChatIo();
  if (!io) return;

  const payload = {
    conversationId: String(conversationId),
    message
  };

  participantIds.forEach((participantId) => {
    io.to(toUserRoom(participantId)).emit('chat:new_message', payload);
  });
}

module.exports = {
  setChatIo,
  getChatIo,
  toUserRoom,
  toConversationRoom,
  emitUnreadCounter,
  emitUnreadCountersForParticipants,
  emitConversationMessage,
  emitConversationUpdate,
  emitDirectMessageToParticipants
};
