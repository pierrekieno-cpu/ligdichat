const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const db = require('../config/database');
const { Op } = require('sequelize');

// Obtenir toutes les conversations de l'utilisateur
router.get('/', authenticateToken, async (req, res) => {
  try {
    const conversations = await db.Conversation.findAll({
      include: [
        {
          model: db.User,
          as: 'Users', // unique alias
          attributes: ['id', 'username', 'avatar', 'isOnline', 'lastSeen'],
          through: { attributes: ['unreadCount'] },
          where: { id: req.user.id } // ne récupérer que les conversations de l'utilisateur
        },
        {
          model: db.Message,
          limit: 1,
          order: [['createdAt', 'DESC']],
          include: [
            {
              model: db.User,
              as: 'sender',
              attributes: ['id', 'username']
            }
          ]
        }
      ],
      order: [['lastMessageAt', 'DESC']]
    });

    // Formater les données
    const formattedConversations = conversations.map(conv => {
      const participant = conv.Users[0]; // l'utilisateur actuel
      const otherUser = conv.Users.find(u => u.id !== req.user.id); // l'autre participant

      return {
        id: conv.id,
        type: conv.type,
        name: conv.name || otherUser?.username || 'Inconnu',
        avatar: otherUser?.avatar,
        isOnline: otherUser?.isOnline,
        lastSeen: otherUser?.lastSeen,
        lastMessage: conv.Messages[0] || null,
        lastMessageAt: conv.lastMessageAt,
        unreadCount: participant?.Participant?.unreadCount || 0,
        otherUserId: otherUser?.id
      };
    });

    res.json(formattedConversations);
  } catch (error) {
    console.error('Erreur récupération conversations:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des conversations' });
  }
});

// Créer ou obtenir une conversation 1-to-1
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { otherUserId } = req.body;

    if (!otherUserId) {
      return res.status(400).json({ error: "ID de l'autre utilisateur requis" });
    }

    // Vérifier si l'autre utilisateur existe
    const otherUser = await db.User.findByPk(otherUserId);
    if (!otherUser) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // Vérifier si une conversation existe déjà
    const existingConversations = await db.sequelize.query(`
      SELECT c.id 
      FROM conversations c
      INNER JOIN participants p1 ON c.id = p1."conversationId"
      INNER JOIN participants p2 ON c.id = p2."conversationId"
      WHERE c.type = 'one-to-one'
        AND p1."userId" = :userId1
        AND p2."userId" = :userId2
    `, {
      replacements: { userId1: req.user.id, userId2: otherUserId },
      type: db.Sequelize.QueryTypes.SELECT
    });

    if (existingConversations.length > 0) {
      const conversation = await db.Conversation.findByPk(existingConversations[0].id, {
        include: [
          {
            model: db.User,
            as: 'Users',
            attributes: ['id', 'username', 'avatar', 'isOnline', 'lastSeen'],
            through: { attributes: [] }
          }
        ]
      });

      return res.json({ conversation, message: 'Conversation existante' });
    }

    // Créer une nouvelle conversation
    const conversation = await db.Conversation.create({ type: 'one-to-one' });

    // Ajouter les participants
    await db.Participant.bulkCreate([
      { userId: req.user.id, conversationId: conversation.id },
      { userId: otherUserId, conversationId: conversation.id }
    ]);

    // Recharger la conversation avec les utilisateurs
    await conversation.reload({
      include: [
        {
          model: db.User,
          as: 'Users',
          attributes: ['id', 'username', 'avatar', 'isOnline', 'lastSeen'],
          through: { attributes: [] }
        }
      ]
    });

    res.status(201).json({ conversation, message: 'Conversation créée' });
  } catch (error) {
    console.error('Erreur création conversation:', error);
    res.status(500).json({ error: 'Erreur lors de la création de la conversation' });
  }
});

// Obtenir les détails d'une conversation
router.get('/:conversationId', authenticateToken, async (req, res) => {
  try {
    const conversation = await db.Conversation.findByPk(req.params.conversationId, {
      include: [
        {
          model: db.User,
          as: 'Users',
          attributes: ['id', 'username', 'avatar', 'isOnline', 'lastSeen'],
          through: { attributes: [] }
        }
      ]
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation non trouvée' });
    }

    // Vérifier que l'utilisateur fait partie de la conversation
    const isParticipant = conversation.Users.some(u => u.id === req.user.id);
    if (!isParticipant) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    res.json(conversation);
  } catch (error) {
    console.error('Erreur récupération conversation:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de la conversation' });
  }
});

module.exports = router;
