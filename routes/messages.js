const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const db = require('../config/database');

// Obtenir les messages d'une conversation
router.get('/conversation/:conversationId', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    // Vérifier que l'utilisateur fait partie de la conversation
    const participant = await db.Participant.findOne({
      where: {
        conversationId,
        userId: req.user.id
      }
    });

    if (!participant) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const messages = await db.Message.findAll({
      where: { conversationId },
      include: [
        {
          model: db.User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar']
        }
      ],
      order: [['createdAt', 'ASC']],
      limit,
      offset
    });

    res.json(messages);
  } catch (error) {
    console.error('Erreur récupération messages:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des messages' });
  }
});

// Envoyer un message
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { conversationId, content, type, fileUrl, fileName, fileSize } = req.body;

    // Vérifier que l'utilisateur fait partie de la conversation
    const participant = await db.Participant.findOne({
      where: {
        conversationId,
        userId: req.user.id
      }
    });

    if (!participant) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    // Créer le message
    const message = await db.Message.create({
      conversationId,
      senderId: req.user.id,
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

    // Incrémenter le compteur de messages non lus pour les autres participants
    await db.Participant.increment('unreadCount', {
      where: {
        conversationId,
        userId: { [db.Sequelize.Op.ne]: req.user.id }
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

    res.status(201).json(message);
  } catch (error) {
    console.error('Erreur envoi message:', error);
    res.status(500).json({ error: 'Erreur lors de l\'envoi du message' });
  }
});

// Marquer les messages comme lus
router.put('/read/:conversationId', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;

    // Vérifier que l'utilisateur fait partie de la conversation
    const participant = await db.Participant.findOne({
      where: {
        conversationId,
        userId: req.user.id
      }
    });

    if (!participant) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    // Marquer les messages comme lus
    await db.Message.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          conversationId,
          senderId: { [db.Sequelize.Op.ne]: req.user.id },
          isRead: false
        }
      }
    );

    // Réinitialiser le compteur de messages non lus
    await participant.update({ unreadCount: 0 });

    res.json({ message: 'Messages marqués comme lus' });
  } catch (error) {
    console.error('Erreur marquage messages lus:', error);
    res.status(500).json({ error: 'Erreur lors du marquage des messages' });
  }
});

module.exports = router;
