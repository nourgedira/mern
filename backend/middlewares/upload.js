
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(__dirname, "../uploads/profiles");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      `${file.fieldname}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`;

    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  // Photo de profil
  if (file.fieldname === "photo") {
    if (file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }
    return cb(new Error("La photo doit être une image."));
  }

  // CV et lettre de motivation : PDF uniquement
  if (
    file.fieldname === "cv" ||
    file.fieldname === "lettreMotivation"
  ) {
    if (
      file.mimetype === "application/pdf" &&
      path.extname(file.originalname).toLowerCase() === ".pdf"
    ) {
      return cb(null, true);
    }

    return cb(new Error("Le CV et la lettre de motivation doivent être au format PDF."));
  }

  return cb(new Error("Type de fichier non autorisé."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

module.exports = upload;
