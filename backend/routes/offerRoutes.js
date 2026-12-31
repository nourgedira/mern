
const router = require("express").Router();

const offerController = require("../controllers/offerController");
const { protect } = require("../middlewares/auth");

// ==========================================
// CONSULTER LES OFFRES
// ==========================================

// Toutes les offres : utilisateur connecté
router.get("/", protect, offerController.getOffers);

// Consulter une offre par ID
router.get("/:id", protect, offerController.getOffer);

// ==========================================
// GESTION DES OFFRES
// ==========================================

// Créer une offre
router.post("/", protect, offerController.createOffer);

// Modifier une offre
router.put("/:id", protect, offerController.updateOffer);

// Supprimer une offre
router.delete("/:id", protect, offerController.deleteOffer);

// Mes offres
router.get(
  "/recruiter/my-offers",
  protect,
  offerController.getMyOffers
);

module.exports = router;
