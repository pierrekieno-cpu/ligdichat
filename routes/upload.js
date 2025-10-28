/**
 * Routes : Upload de fichiers (images, audio, vidéo, documents)
 * Sécurisé avec JWT et compatible avec Multer
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const multer = require('multer');
const { authenticateToken } = require('../middleware/auth');

// === 1️⃣ Configuration du dossier d’upload ===
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// === 2️⃣ Configuration du stockage Multer ===
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = 'files';
    if (file.mimetype.startsWith('image/')) folder = 'images';
    else if (file.mimetype.startsWith('audio/')) folder = 'audio';
    else if (file.mimetype.startsWith('video/')) folder = 'video';

    const dest = path.join(UPLOAD_DIR, folder);
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${uuidv4()}${ext}`;
    cb(null, uniqueName);
  }
});

// === 3️⃣ Types de fichiers autorisés ===
const allowedTypes = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'audio/mpeg', 'audio/wav', 'audio/ogg',
  'video/mp4', 'video/mkv', 'video/webm',
  'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (allowedTypes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Type de fichier non autorisé'), false);
  },
  limits: { fileSize: 20 * 1024 * 1024 } // 20 Mo
});

// === 4️⃣ POST /api/upload ===
// Upload d’un fichier
router.post('/', authenticateToken, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier envoyé.' });

  let fileType = 'file';
  if (req.file.mimetype.startsWith('image/')) fileType = 'image';
  else if (req.file.mimetype.startsWith('audio/')) fileType = 'audio';
  else if (req.file.mimetype.startsWith('video/')) fileType = 'video';

  const folderName = path.basename(req.file.destination);
  const fileUrl = `/uploads/${folderName}/${req.file.filename}`;

  res.json({
    message: 'Fichier uploadé avec succès ✅',
    file: {
      url: fileUrl,
      name: req.file.originalname,
      size: req.file.size,
      type: fileType
    }
  });
});

// === 5️⃣ GET /api/upload/files ===
// Liste tous les fichiers uploadés (classés par date)
router.get('/files', authenticateToken, (req, res) => {
  const categories = ['images', 'audio', 'video', 'files'];
  let allFiles = [];

  try {
    categories.forEach(folder => {
      const dir = path.join(UPLOAD_DIR, folder);
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).map(name => {
          const filePath = path.join(dir, name);
          const stats = fs.statSync(filePath);
          return {
            name,
            type: folder,
            url: `/uploads/${folder}/${name}`,
            size: (stats.size / 1024).toFixed(2), // taille en Ko
            createdAt: stats.ctime
          };
        });
        allFiles = allFiles.concat(files);
      }
    });

    // Tri par date décroissante
    allFiles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(allFiles);
  } catch (error) {
    console.error('Erreur lecture fichiers:', error);
    res.status(500).json({ error: 'Erreur lors du chargement des fichiers.' });
  }
});

// === 6️⃣ DELETE /api/upload/:type/:name ===
// Supprimer un fichier par type et nom
router.delete('/:type/:name', authenticateToken, (req, res) => {
  const { type, name } = req.params;
  const validFolders = ['images', 'audio', 'video', 'files'];

  if (!validFolders.includes(type))
    return res.status(400).json({ error: 'Type de fichier invalide.' });

  const filePath = path.join(UPLOAD_DIR, type, name);

  if (!fs.existsSync(filePath))
    return res.status(404).json({ error: 'Fichier introuvable.' });

  try {
    fs.unlinkSync(filePath);
    res.json({ message: `Fichier ${name} supprimé avec succès ✅` });
  } catch (err) {
    console.error('Erreur suppression:', err);
    res.status(500).json({ error: 'Erreur lors de la suppression du fichier.' });
  }
});

// === 7️⃣ Gestion des erreurs Multer ===
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError)
    return res.status(400).json({ error: `Erreur Multer : ${err.message}` });
  if (err) return res.status(400).json({ error: err.message });
  next();
});

module.exports = router;
