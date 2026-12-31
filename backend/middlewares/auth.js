
const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Token manquant dans Authorization"
      });
    }

    const token = header.split(" ")[1];

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET absent du fichier .env");

      return res.status(500).json({
        message: "Configuration serveur incorrecte"
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    console.log("JWT décodé :", decoded);

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "Utilisateur introuvable dans MongoDB"
      });
    }

    console.log("Utilisateur authentifié :", user.email);
    console.log("Rôle :", user.role);

    req.user = user;

    next();

  } catch (error) {
    console.error("Erreur middleware JWT :", error.message);

    return res.status(401).json({
      message: "Token invalide ou expiré",
      error: error.message
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {

    if (!req.user) {
      return res.status(401).json({
        message: "Utilisateur non authentifié"
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Accès interdit pour votre rôle",
        role: req.user.role
      });
    }

    next();
  };
};
