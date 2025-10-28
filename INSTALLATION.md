# Guide d'Installation Rapide de l'application - Ligdichat

##  Installation 

### Étape 1 : Prérequis

Assurez-vous d'avoir installé :
- Node.js** (v14 ou supérieur) - [Télécharger](https://nodejs.org/)
- PostgreSQL** (v12 ou supérieur) - [Télécharger](https://www.postgresql.org/download/)

### Étape 2 : Configuration PostgreSQL

Ouvrez un terminal PostgreSQL :

```bash
# Windows
psql -U postgres

# Mac/Linux
sudo -u postgres psql
```

Créez la base de données :

```sql
CREATE DATABASE ligdichat;
\q
```

### Étape 3 : Installation des dépendances

```bash
# Naviguez dans le dossier
cd ligdichat

# Installez les dépendances Node.js
npm install
```

### Étape 4 : Configuration

Le fichier `.env` est déjà configuré avec des valeurs par défaut.

Si votre PostgreSQL utilise un mot de passe différent, modifiez `.env` :

```env
DB_PASSWORD=votre_mot_de_passe
```

### Étape 5 : Initialisation de la base de données (Optionnel)

Pour créer des utilisateurs de test :

```bash
npm run db:migrate
```

Cela crée 3 utilisateurs :
- alice@ligdichat.com / password123
- bob@ligdichat.com / password123
- charlie@ligdichat.com / password123

### Étape 6 : Démarrer l'application

```bash
# Mode développement (avec auto-reload)
npm run dev

# OU mode production
npm start
```

### Étape 7 : Accéder à l'application

Ouvrez votre navigateur : http://localhost:3000 et non sur http://localhost:3000/api

---


1. **Créez un compte** ou utilisez un compte de test
2. Créez une conversation avec un autre utilisateur
3. Chattez en temps réel avec texte, images, audio, vidéo

---

## 📱 Installation PWA (Sur mobile)

### Android (Chrome)
1. Ouvrez http://votre-ip:3000 sur votre mobile
2. Menu (⋮) → "Ajouter à l'écran d'accueil"

### iOS (Safari)
1. Ouvrez http://votre-ip:3000 sur votre telephone
2. Bouton Partager → "Sur l'écran d'accueil"

---

## ❓ Problèmes courants

### La connexion PostgreSQL échoue
```bash
# Vérifiez que PostgreSQL est démarré
sudo systemctl status postgresql   # Linux
brew services list                  # Mac
# Windows : Services → PostgreSQL

# Testez la connexion
psql -U postgres -d ligdichat en mode administrateur sur powershel
```

### Le port 3000 est déjà utilisé
Modifiez `PORT=3001` dans `.env`

### Erreur "Cannot find module"
```bash
rm -rf node_modules package-lock.json
npm install
```

---

## 🔒 Sécurité en Production

Avant de déployer en production :

1. Changez JWT_SECRET dans `.env`
2. Utilisez HTTPS (Let's Encrypt)
3. Configurez les CORS dans `server.js`
4. Activez les limites de taux (rate limiting)
5. Configurez un reverse proxy (nginx)

---

## 📧 Support

Pour toute question : Consultez README.md ou la documentation


