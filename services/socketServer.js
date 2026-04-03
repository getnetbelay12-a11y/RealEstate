const { Server } = require('socket.io');
const {
  getConversationForUser,
  sendMessageInConversation,
  markConversationReadForUser
} = require('./chatMessageService');
const {
  setChatIo,
  toUserRoom,
  toConversationRoom,
  emitUnreadCounter,
  emitUnreadCountersForParticipants,
  emitConversationMessage,
  emitConversationUpdate,
  emitDirectMessageToParticipants
} = require('./chatRealtimeService');
const { getUserFromToken } = require('../middleware/auth');

function parseSocketToken(socket) {
  const fromAuth = socket.handshake.auth?.token;
  if (fromAuth) {
    return String(fromAuth).replace(/^Bearer\s+/i, '').trim();
  }

  const fromHeader = socket.handshake.headers?.authorization;
  if (fromHeader) {
    return String(fromHeader).replace(/^Bearer\s+/i, '').trim();
  }

  const fromQuery = socket.handshake.query?.token;
  if (fromQuery) {
    return String(fromQuery).replace(/^Bearer\s+/i, '').trim();
  }

  return null;
}

function resolveCorsOrigin() {
  if (!process.env.SOCKET_CORS_ORIGIN) {
    return true;
  }

  return process.env.SOCKET_CORS_ORIGIN
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: resolveCorsOrigin(),
      methods: ['GET', 'POST']
    }
  });

  setChatIo(io);

  io.use((socket, next) => {
    try {
      const token = parseSocketToken(socket);
      if (!token) {
        return next(new Error('Unauthorized'));
      }

      const user = getUserFromToken(token);
      socket.user = user;
      return next();
    } catch (_error) {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user.userId;
    socket.join(toUserRoom(userId));

    await emitUnreadCounter({ userId });

    socket.on('chat:join_conversation', async (payload = {}, ack) => {
      try {
        const conversation = await getConversationForUser(payload.conversationId, userId);
        socket.join(toConversationRoom(conversation._id));
        await emitUnreadCounter({ userId, conversationId: conversation._id });

        if (typeof ack === 'function') {
          ack({ ok: true, conversationId: String(conversation._id) });
        }
      } catch (error) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: error.message || 'Failed to join conversation' });
        }
      }
    });

    socket.on('chat:leave_conversation', (payload = {}, ack) => {
      try {
        if (!payload.conversationId) {
          if (typeof ack === 'function') {
            ack({ ok: false, error: 'conversationId is required' });
          }
          return;
        }

        socket.leave(toConversationRoom(payload.conversationId));

        if (typeof ack === 'function') {
          ack({ ok: true });
        }
      } catch (error) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: error.message || 'Failed to leave conversation' });
        }
      }
    });

    socket.on('chat:send_message', async (payload = {}, ack) => {
      try {
        const { conversation, message } = await sendMessageInConversation({
          conversationId: payload.conversationId,
          senderId: userId,
          text: payload.text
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

        if (typeof ack === 'function') {
          ack({ ok: true, conversationId: String(conversation._id), message });
        }
      } catch (error) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: error.message || 'Failed to send message' });
        }
      }
    });

    socket.on('chat:mark_read', async (payload = {}, ack) => {
      try {
        const { conversation, updatedCount } = await markConversationReadForUser({
          conversationId: payload.conversationId,
          userId
        });

        await emitUnreadCounter({ userId, conversationId: conversation._id });

        if (typeof ack === 'function') {
          ack({
            ok: true,
            conversationId: String(conversation._id),
            updatedCount
          });
        }
      } catch (error) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: error.message || 'Failed to mark messages as read' });
        }
      }
    });
  });

  return io;
}

module.exports = { initSocketServer };
