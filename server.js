require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const db = require('./config/database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const conversationRoutes = require('./routes/conversations');
const messageRoutes = require('./routes/messages');
const uploadRoutes = require('./routes/upload');
const socketHandler = require('./sockets/socketHandler');


const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir les fichiers statiques
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/upload', uploadRoutes);

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Ligdichat API is running' });
});

// Gestion 404 API (routes API non trouvées)
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Gestion des WebSockets
socketHandler(io);

// Fallback pour SPA : renvoyer index.html pour toutes les autres routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Synchronisation de la base de données et démarrage du serveur
const PORT = process.env.PORT || 3000;

db.sequelize.sync({ alter: true })
  .then(() => {
    console.log('✅ Base de données synchronisée');
    server.listen(PORT, () => {
      console.log(`🚀 Serveur Ligdichat démarré sur le port ${PORT}`);
      console.log(`📡 WebSocket actif`);
      console.log(`🌐 API disponible sur http://localhost:${PORT}/api`);
    });
  })
  .catch(err => {
    console.error('❌ Erreur de synchronisation de la base de données:', err);
  });

 

module.exports = { app, io };
