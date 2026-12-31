
const router = require("express").Router();

const interviewController = require("../controllers/interviewController");
const { protect, authorize } = require("../middlewares/auth");

// ==========================================
// ESPACE CANDIDAT
// ==========================================

// Consulter mes entretiens
router.get(
  "/mine",
  protect,
  authorize("candidate"),
  interviewController.getMine
);

// ==========================================
// ESPACE RECRUTEUR
// ==========================================

// Routes réservées aux recruteurs et administrateurs
router.use(
  protect,
  authorize("recruiter", "admin")
);

// Créer un entretien
router.post(
  "/",
  interviewController.create
);

// Consulter les entretiens d'une candidature
router.get(
  "/application/:appId",
  interviewController.getByApplication
);

// Modifier un entretien
router.put(
  "/:id",
  interviewController.update
);

// Supprimer un entretien
router.delete(
  "/:id",
  interviewController.remove
);

module.exports = router;
