const jwt = require('jsonwebtoken');
const db = require('../config/database');

// Map pour suivre les utilisateurs connectés
const connectedUsers = new Map();

module.exports = (io) => {
  // Middleware d'authentification Socket.io
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentification requise'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await db.User.findByPk(decoded.userId);

      if (!user) {
        return next(new Error('Utilisateur non trouvé'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Token invalide'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`✅ Utilisateur connecté: ${socket.user.username} (${socket.userId})`);

    // Mettre à jour le statut en ligne
    await socket.user.update({ isOnline: true, lastSeen: new Date() });
    connectedUsers.set(socket.userId, socket.id);

    // Rejoindre les rooms des conversations
    const participants = await db.Participant.findAll({
      where: { userId: socket.userId }
    });

    participants.forEach(p => {
      socket.join(`conversation:${p.conversationId}`);
    });

    // Notifier les autres utilisateurs de la connexion
    socket.broadcast.emit('user:online', {
      userId: socket.userId,
      isOnline: true
    });

    // Rejoindre une conversation
    socket.on('conversation:join', (conversationId) => {
      socket.join(`conversation:${conversationId}`);
      console.log(`User ${socket.userId} joined conversation ${conversationId}`);
    });

    // Quitter une conversation
    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
      console.log(`User ${socket.userId} left conversation ${conversationId}`);
    });

    // Nouveau message
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, content, type, fileUrl, fileName, fileSize } = data;

        // Créer le message
        const message = await db.Message.create({
          conversationId,
          senderId: socket.userId,
          content,
          type: type || 'text',
          fileUrl,
          fileName,
          fileSize
        });

        // Mettre à jour la conversation
        await db.Conversation.update(
          { lastMessageAt: new Date() },
          { where: { id: conversationId } }
        );

        // Incrémenter le compteur de messages non lus
        await db.Participant.increment('unreadCount', {
          where: {
            conversationId,
            userId: { [db.Sequelize.Op.ne]: socket.userId }
          }
        });

        // Recharger le message avec le sender
        await message.reload({
          include: [
            {
              model: db.User,
              as: 'sender',
              attributes: ['id', 'username', 'avatar']
            }
          ]
        });

        // Envoyer le message à tous les participants de la conversation
        io.to(`conversation:${conversationId}`).emit('message:new', message);

        // Envoyer une notification aux participants hors ligne
        const participants = await db.Participant.findAll({
          where: { 
            conversationId,
            userId: { [db.Sequelize.Op.ne]: socket.userId }
          },
          include: [{ model: db.User }]
        });

        participants.forEach(p => {
          if (!connectedUsers.has(p.userId)) {
            // Ici, vous pourriez envoyer une notification push
            console.log(`Notification à envoyer à ${p.User.username}`);
          }
        });

      } catch (error) {
        console.error('Erreur envoi message:', error);
        socket.emit('error', { message: 'Erreur lors de l\'envoi du message' });
      }
    });

    // Utilisateur en train de taper
    socket.on('typing:start', (data) => {
      const { conversationId } = data;
      socket.to(`conversation:${conversationId}`).emit('typing:user', {
        userId: socket.userId,
        username: socket.user.username,
        isTyping: true
      });
    });

    socket.on('typing:stop', (data) => {
      const { conversationId } = data;
      socket.to(`conversation:${conversationId}`).emit('typing:user', {
        userId: socket.userId,
        username: socket.user.username,
        isTyping: false
      });
    });

    // Messages lus
    socket.on('messages:read', async (data) => {
      try {
        const { conversationId } = data;

        // Marquer les messages comme lus
        await db.Message.update(
          { isRead: true, readAt: new Date() },
          {
            where: {
              conversationId,
              senderId: { [db.Sequelize.Op.ne]: socket.userId },
              isRead: false
            }
          }
        );

        // Réinitialiser le compteur
        await db.Participant.update(
          { unreadCount: 0 },
          {
            where: {
              conversationId,
              userId: socket.userId
            }
          }
        );

        // Notifier les autres participants
        socket.to(`conversation:${conversationId}`).emit('messages:read', {
          conversationId,
          readBy: socket.userId
        });

      } catch (error) {
        console.error('Erreur marquage messages lus:', error);
      }
    });

    // Déconnexion
    socket.on('disconnect', async () => {
      console.log(`❌ Utilisateur déconnecté: ${socket.user.username}`);

      // Mettre à jour le statut hors ligne
      await socket.user.update({ isOnline: false, lastSeen: new Date() });
      connectedUsers.delete(socket.userId);

      // Notifier les autres utilisateurs
      socket.broadcast.emit('user:offline', {
        userId: socket.userId,
        isOnline: false,
        lastSeen: new Date()
      });
    });
  });
};
