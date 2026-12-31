
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

// ===============================
// 1. Vérification configuration
// ===============================
console.log("EMAIL_USER :", process.env.EMAIL_USER ? "Configuré" : "MANQUANT");
console.log("EMAIL_PASS :", process.env.EMAIL_PASS ? "Configuré" : "MANQUANT");

// ===============================
// 2. Connexion MongoDB
// ===============================
connectDB();

// ===============================
// 3. Configuration CORS
// ===============================
app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    process.env.FRONTEND_URL
  ].filter(Boolean),
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// ===============================
// 4. Middleware
// ===============================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ===============================
// 5. Route principale
// ===============================
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API Recrutement OK"
  });
});

// ===============================
// 6. Routes API
// ===============================
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/offers", require("./routes/offerRoutes"));
app.use("/api/applications", require("./routes/applicationRoutes"));
app.use("/api/interviews", require("./routes/interviewRoutes"));
app.use("/api/profiles", require("./routes/profileRoutes"));
// ===============================
// 7. Fichiers uploadés
// ===============================
app.use("/uploads", express.static("uploads"));

// ===============================
// 8. Route inexistante
// ===============================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route introuvable"
  });
});

// ===============================
// 9. Gestion des erreurs
// ===============================
app.use((err, req, res, next) => {
  console.error("Erreur serveur :", err);

  res.status(500).json({
    success: false,
    message: "Erreur interne du serveur"
  });
});

// ===============================
// 10. Démarrage serveur
// ===============================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log(`API démarrée sur http://localhost:${PORT}`);
  console.log("Configuration email chargée");
  console.log("--------------------------------");
});
