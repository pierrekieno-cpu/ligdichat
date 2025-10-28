const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const db = require('../config/database');
const upload = require('../middleware/upload');

// Obtenir tous les utilisateurs (pour créer une conversation)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const users = await db.User.findAll({
      where: {
        id: { [db.Sequelize.Op.ne]: req.user.id }
      },
      attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen']
    });

    res.json(users);
  } catch (error) {
    console.error('Erreur récupération utilisateurs:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des utilisateurs' });
  }
});

// Obtenir le profil d'un utilisateur
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.userId, {
      attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen']
    });

    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    res.json(user);
  } catch (error) {
    console.error('Erreur récupération utilisateur:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de l\'utilisateur' });
  }
});

// Mettre à jour le profil
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { username } = req.body;
    
    await req.user.update({ username });

    res.json({
      message: 'Profil mis à jour',
      user: {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        avatar: req.user.avatar
      }
    });
  } catch (error) {
    console.error('Erreur mise à jour profil:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du profil' });
  }
});

// Mettre à jour l'avatar
router.post('/avatar', authenticateToken, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier envoyé' });
    }

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await req.user.update({ avatar: avatarUrl });

    res.json({
      message: 'Avatar mis à jour',
      avatar: avatarUrl
    });
  } catch (error) {
    console.error('Erreur mise à jour avatar:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'avatar' });
  }
});

module.exports = router;
