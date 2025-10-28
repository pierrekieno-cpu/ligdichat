const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'ligdichat',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'motdepasse123',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Import des modèles
db.User = require('../models/User')(sequelize, Sequelize);
db.Conversation = require('../models/Conversation')(sequelize, Sequelize);
db.Message = require('../models/Message')(sequelize, Sequelize);
db.Participant = require('../models/Participant')(sequelize, Sequelize);

// Relations
// User <-> Conversation (many-to-many via Participant)
db.User.belongsToMany(db.Conversation, { through: db.Participant, foreignKey: 'userId' });
db.Conversation.belongsToMany(db.User, { through: db.Participant, foreignKey: 'conversationId' });

// Message -> User (sender)
db.Message.belongsTo(db.User, { as: 'sender', foreignKey: 'senderId' });
db.User.hasMany(db.Message, { foreignKey: 'senderId' });

// Message -> Conversation
db.Message.belongsTo(db.Conversation, { foreignKey: 'conversationId' });
db.Conversation.hasMany(db.Message, { foreignKey: 'conversationId' });

// Participant -> User
db.Participant.belongsTo(db.User, { foreignKey: 'userId' });

// Participant -> Conversation
db.Participant.belongsTo(db.Conversation, { foreignKey: 'conversationId' });

module.exports = db;
