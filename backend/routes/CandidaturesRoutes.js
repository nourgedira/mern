const router = require("express").Router();
const applicationController = require("../controllers/CandidaturesController");
const { protect, authorize } = require("../middlewares/auth");
const upload = require("../middlewares/upload");

router.get("/mine", protect, authorize("candidate"), applicationController.getMyApplications);
router.post("/offer/:offerId", protect, authorize("candidate"), upload.fields([{ name: "cv", maxCount: 1 }, { name: "lettreMotivation", maxCount: 1 }]), applicationController.createApplication);
router.delete("/:id", protect, authorize("candidate", "admin"), applicationController.deleteApplication);

router.get("/recruiter", protect, authorize("recruiter", "admin"), applicationController.getRecruiterApplications);
router.get("/offer/:offerId", protect, authorize("recruiter", "admin"), applicationController.getOfferApplications);
router.put("/:id/status", protect, authorize("recruiter", "admin"), applicationController.updateApplicationStatus);

router.get("/:id/file/:type", protect, applicationController.openApplicationFile);

router.get("/", protect, authorize("admin"), applicationController.getAllApplications);

module.exports = router;