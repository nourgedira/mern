
const router = require("express").Router();

const applicationController = require("../controllers/applicationController");
const { protect, authorize } = require("../middlewares/auth");
const upload = require("../middlewares/upload");

// ==========================================
// VÉRIFICATION DES FONCTIONS
// ==========================================

const requiredFunctions = [
  "createApplication",
  "getMyApplications",
  "getOfferApplications",
  "getRecruiterApplications",
  "getAllApplications",
  "updateApplicationStatus",
  "deleteApplication",
  "openApplicationFile"
];

requiredFunctions.forEach((fn) => {
  if (typeof applicationController[fn] !== "function") {
    throw new Error(`applicationController.${fn} n'est pas une fonction`);
  }
});

// ==========================================
// ESPACE CANDIDAT
// ==========================================

// Consulter mes candidatures
router.get(
  "/mine",
  protect,
  authorize("candidate"),
  applicationController.getMyApplications
);

// Déposer une candidature
router.post(
  "/offer/:offerId",
  protect,
  authorize("candidate"),
  upload.fields([
    { name: "cv", maxCount: 1 },
    { name: "lettreMotivation", maxCount: 1 }
  ]),
  applicationController.createApplication
);

// Supprimer une candidature
router.delete(
  "/:id",
  protect,
  authorize("candidate", "admin"),
  applicationController.deleteApplication
);

// ==========================================
// ESPACE RECRUTEUR
// ==========================================

// Consulter les candidatures reçues
router.get(
  "/recruiter",
  protect,
  authorize("recruiter", "admin"),
  applicationController.getRecruiterApplications
);

// Consulter les candidatures d'une offre
router.get(
  "/offer/:offerId",
  protect,
  authorize("recruiter", "admin"),
  applicationController.getOfferApplications
);

// Modifier le statut d'une candidature
router.put(
  "/:id/status",
  protect,
  authorize("recruiter", "admin"),
  applicationController.updateApplicationStatus
);

// ==========================================
// OUVRIR LES DOCUMENTS
// ==========================================

router.get(
  "/:id/file/:type",
  protect,
  applicationController.openApplicationFile
);

// ==========================================
// ESPACE ADMIN
// ==========================================

// Consulter toutes les candidatures
router.get(
  "/",
  protect,
  authorize("admin"),
  applicationController.getAllApplications
);

module.exports = router;
