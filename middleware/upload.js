/**
 * Middleware d'upload de fichiers pour Ligdichat
 * Gère images, audio, vidéo, avatars et documents avec sécurité renforcée
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

// === 1️⃣ Configuration des chemins d'upload ===
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
const dirs = ['avatars', 'images', 'audio', 'video', 'files'];

dirs.forEach(dir => {
  const fullPath = path.join(uploadDir, dir);
  try {
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
      console.log(`✅ Dossier créé : ${fullPath}`);
    }
  } catch (error) {
    console.error(`❌ Erreur création dossier ${fullPath}:`, error.message);
    process.exit(1);
  }
});

// === 2️⃣ Types MIME autorisés ===
const ALLOWED_TYPES = {
  image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  audio: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/m4a'],
  video: ['video/mp4', 'video/mpeg', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo'],
  document: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
};

function detectFileType(mimetype) {
  if (ALLOWED_TYPES.image.includes(mimetype)) return 'images';
  if (ALLOWED_TYPES.audio.includes(mimetype)) return 'audio';
  if (ALLOWED_TYPES.video.includes(mimetype)) return 'video';
  if (ALLOWED_TYPES.document.includes(mimetype)) return 'files';
  return null;
}

// === 3️⃣ Stockage Multer ===
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = detectFileType(file.mimetype);

    const isAvatar = req.query.type === 'avatar' || req.headers['x-upload-type'] === 'avatar';
    if (isAvatar && file.mimetype.startsWith('image/')) folder = 'avatars';

    if (!folder) return cb(new Error(`Type MIME non autorisé : ${file.mimetype}`));

    const dest = path.join(uploadDir, folder);
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });

    cb(null, dest);
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${uuidv4()}${ext}`;
    req.uploadedFileName = file.originalname;
    cb(null, uniqueName);
  }
});

// === 4️⃣ Filtrage de fichiers ===
const fileFilter = (req, file, cb) => {
  const mimetype = file.mimetype.toLowerCase();
  const allAllowed = [
    ...ALLOWED_TYPES.image,
    ...ALLOWED_TYPES.audio,
    ...ALLOWED_TYPES.video,
    ...ALLOWED_TYPES.document
  ];

  if (!allAllowed.includes(mimetype)) {
    return cb(new Error(`Type de fichier non autorisé : ${mimetype}`));
  }

  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExt = [
    '.jpeg', '.jpg', '.png', '.gif', '.webp', '.svg',
    '.mp3', '.wav', '.ogg', '.webm', '.aac', '.m4a',
    '.mp4', '.avi', '.mov', '.mpeg',
    '.pdf', '.doc', '.docx', '.txt', '.xls', '.xlsx'
  ];

  if (!allowedExt.includes(ext)) {
    return cb(new Error(`Extension non autorisée : ${ext}`));
  }

  cb(null, true);
};

// === 5️⃣ Limites ===
const limits = {
  fileSize: parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024, // 50 Mo max
  files: 1
};

// === 6️⃣ Initialisation Multer ===
const multerInstance = multer({ storage, fileFilter, limits });

// === 7️⃣ Middleware d'erreur ===
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Fichier trop volumineux', max: `${limits.fileSize / 1048576} Mo` });
    }
    return res.status(400).json({ error: `Erreur Multer : ${err.message}` });
  } else if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
};

// === 8️⃣ Fonctions utilitaires ===
const getPublicUrl = (req, filePath) => {
  const relativePath = path.relative(uploadDir, filePath);
  const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/uploads/${relativePath.replace(/\\/g, '/')}`;
};

// === 9️⃣ Export compatible ===
module.exports = multerInstance; // ✅ pour permettre upload.single()
module.exports.handleUploadError = handleUploadError;
module.exports.getPublicUrl = getPublicUrl;
module.exports.ALLOWED_TYPES = ALLOWED_TYPES;
module.exports.uploadDir = uploadDir;
