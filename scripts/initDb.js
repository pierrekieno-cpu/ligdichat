require('dotenv').config();
const db = require('../config/database');
const bcrypt = require('bcryptjs');

async function initDatabase() {
  try {
    console.log('🔄 Initialisation de la base de données...');

    // Synchroniser tous les modèles
    await db.sequelize.sync({ force: true });
    console.log('✅ Base de données synchronisée');

    // Créer des utilisateurs de test
    const users = [
      {
        username: 'Alice',
        email: 'alice@ligdichat.com',
        password: await bcrypt.hash('password123', 10)
      },
      {
        username: 'Bob',
        email: 'bob@ligdichat.com',
        password: await bcrypt.hash('password123', 10)
      },
      {
        username: 'Charlie',
        email: 'charlie@ligdichat.com',
        password: await bcrypt.hash('password123', 10)
      }
    ];

    for (const userData of users) {
      await db.User.create(userData);
      console.log(`✅ Utilisateur créé: ${userData.username}`);
    }

    console.log('\n✨ Base de données initialisée avec succès !');
    console.log('\n📝 Utilisateurs de test créés :');
    console.log('- alice@ligdichat.com / password123');
    console.log('- bob@ligdichat.com / password123');
    console.log('- charlie@ligdichat.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation:', error);
    process.exit(1);
  }
}

initDatabase();
