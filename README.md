#  Ligdichat - Application PWA de Chat en Temps Réel

Application de chat inspirée du design LIGDI avec envoi/réception de texte, images, audio et vidéo.

## Caractéristiques

###  Fonctionnalités
- ✅ Authentification (inscription/connexion)
- ✅ Chat 1-to-1 en temps réel
- ✅ Envoi de texte, images, audio et vidéo
- ✅ Liste des conversations avec aperçu
- ✅ Statuts en ligne/hors ligne
- ✅ Indicateur "en train d'écrire..."
- ✅ Compteur de messages non lus
- ✅ Notifications en temps réel
- ✅ PWA (fonctionne hors ligne)
- ✅ Design responsive mobile-first

### Design
- Couleurs inspirées de LIGDI 
- Organisation des boutons style WhatsApp
- Interface arrondie et moderne
- Navigation inférieure pour mobile
- Animations fluides

###  Stack Technique

**Backend:**
- Node.js + Express
- WebSocket (Socket.io)
- PostgreSQL + Sequelize ORM
- JWT pour l'authentification
- Multer pour l'upload de fichiers

**Frontend:**
- HTML5 / CSS3 / JavaScript Vanilla
- PWA (Progressive Web App)
- Service Worker
- Font Awesome pour les icônes

## Installation

### Prérequis
- Node.js (v14+)
- PostgreSQL (v12+)
- npm ou yarn

### 1. Configuration de la base de données

Créez une base de données PostgreSQL :

```bash
# Connectez-vous à PostgreSQL
psql -U postgres

# Créez la base de données
CREATE DATABASE ligdichat;

# Créez un utilisateur (optionnel)
CREATE USER ligdichat_user WITH PASSWORD 'votre_mot_de_passe';
GRANT ALL PRIVILEGES ON DATABASE ligdichat TO ligdichat_user;
```

### 2. Installation des dépendances

```bash
# Naviguez dans le dossier du projet
cd ligdichat

# Installez les dépendances
npm install
```

### 3. Configuration de l'environnement

Copiez le fichier `.env.example` en `.env` et configurez les variables :

```bash
cp .env.example .env
```

Modifiez le fichier `.env` :

```env
PORT=3000
NODE_ENV=development

# Configuration PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ligdichat
DB_USER=postgres
DB_PASSWORD=votre_mot_de_passe

# JWT Secret (IMPORTANT : Changez en production !)
JWT_SECRET=votre_secret_jwt_super_securise

# Configuration des fichiers
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

### 4. Démarrage de l'application

```bash
# Mode développement (avec nodemon)
npm run dev

# Mode production
npm start
```

L'application sera accessible sur : http://localhost:3000

##  Utilisation

### Première utilisation

1. **Inscription** : Créez un compte avec email et mot de passe
2. **Connexion** : Connectez-vous avec vos identifiants
3. **Nouvelle conversation** : Cliquez sur "Nouvelle conversation" et sélectionnez un contact
4. **Chattez** : Envoyez des messages texte ou des fichiers multimédias

### Envoi de fichiers

1. Cliquez sur l'icône trombone 📎
2. Choisissez le type de fichier (Image, Audio, Vidéo)
3. Sélectionnez votre fichier
4. Le fichier est automatiquement envoyé

### Installation PWA

Sur mobile :
1. Ouvrez l'application dans Chrome/Safari
2. Appuyez sur "Ajouter à l'écran d'accueil"
3. L'application s'installe comme une app native

##  Structure du projet

```
ligdichat/
├── config/
│   └── database.js          # Configuration Sequelize
├── middleware/
│   ├── auth.js              # Middleware d'authentification
│   └── upload.js            # Configuration Multer
├── models/
│   ├── User.js              # Modèle utilisateur
│   ├── Conversation.js      # Modèle conversation
│   ├── Message.js           # Modèle message
│   └── Participant.js       # Modèle participant
├── routes/
│   ├── auth.js              # Routes authentification
│   ├── users.js             # Routes utilisateurs
│   ├── conversations.js     # Routes conversations
│   ├── messages.js          # Routes messages
│   └── upload.js            # Routes upload
├── sockets/
│   └── socketHandler.js     # Gestion WebSocket
├── public/
│   ├── css/
│   │   └── styles.css       # Styles CSS
│   ├── js/
│   │   └── app.js           # JavaScript frontend
│   ├── index.html           # Page principale
│   ├── manifest.json        # Manifest PWA
│   └── sw.js                # Service Worker
├── uploads/                 # Dossier des fichiers uploadés
├── .env                     # Variables d'environnement
├── .env.example             # Exemple de configuration
├── package.json             # Dépendances npm
├── server.js                # Point d'entrée
└── README.md                # Documentation
```

##  API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion

### Utilisateurs
- `GET /api/users` - Liste des utilisateurs
- `GET /api/users/:userId` - Profil d'un utilisateur
- `PUT /api/users/profile` - Mise à jour du profil
- `POST /api/users/avatar` - Upload de l'avatar

### Conversations
- `GET /api/conversations` - Liste des conversations
- `POST /api/conversations/create` - Créer une conversation
- `GET /api/conversations/:conversationId` - Détails d'une conversation

### Messages
- `GET /api/messages/conversation/:conversationId` - Messages d'une conversation
- `POST /api/messages` - Envoyer un message
- `PUT /api/messages/read/:conversationId` - Marquer comme lu

### Upload
- `POST /api/upload` - Upload d'un fichier

##  Événements WebSocket

### Côté client → serveur
- `conversation:join` - Rejoindre une conversation
- `conversation:leave` - Quitter une conversation
- `message:send` - Envoyer un message
- `typing:start` - Commencer à taper
- `typing:stop` - Arrêter de taper
- `messages:read` - Marquer comme lu

### Côté serveur → client
- `message:new` - Nouveau message
- `typing:user` - Utilisateur en train de taper
- `user:online` - Utilisateur en ligne
- `user:offline` - Utilisateur hors ligne
- `messages:read` - Messages lus

```

## Dépannage

### La base de données ne se connecte pas
- Vérifiez que PostgreSQL est démarré
- Vérifiez les credentials dans `.env`
- Testez la connexion : `psql -U postgres -d ligdichat`

### Les WebSocket ne fonctionnent pas
- Vérifiez que le port 3000 est ouvert
- Vérifiez les CORS dans `server.js`

### Les fichiers ne s'uploadent pas
- Vérifiez que le dossier `uploads/` existe
- Vérifiez les permissions : `chmod 755 uploads`
- Vérifiez MAX_FILE_SIZE dans `.env`



**Bon chat ! 💬**
