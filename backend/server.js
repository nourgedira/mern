
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://mern-frontend-i0bt.onrender.com",
  process.env.FRONTEND_URL
].filter(Boolean);

// Configuration CORS
app.use(cors({
  origin: allowedOrigins
}));

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Route principale
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API Recrutement OK"
  });
});

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/offers", require("./routes/offerRoutes"));
app.use("/api/candidatures", require("./routes/CandidaturesRoutes"));
app.use("/api/interviews", require("./routes/interviewRoutes"));
app.use("/api/profiles", require("./routes/profileRoutes"));

// Fichiers uploadés
app.use("/uploads", express.static("uploads"));

// Route introuvable
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route introuvable"
  });
});

// Gestion des erreurs
app.use((err, req, res, next) => {
  console.error("Erreur serveur :", err.message);
  res.status(500).json({
    success: false,
    message: "Erreur interne du serveur"
  });
});

// Démarrage du serveur après connexion MongoDB
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT);
  } catch (err) {
    console.error("Erreur de démarrage :", err.message);
    process.exit(1);
  }
}

startServer();

module.exports = app;
