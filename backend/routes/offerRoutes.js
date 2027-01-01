
const router = require("express").Router();

const offerController = require("../controllers/offerController");
const { protect } = require("../middlewares/auth");
router.get("/", protect, offerController.getOffers);
router.get("/:id", protect, offerController.getOffer);
router.post("/", protect, offerController.createOffer);
router.put("/:id", protect, offerController.updateOffer);
router.delete("/:id", protect, offerController.deleteOffer);
router.get("/recruiter/my-offers", protect, offerController.getMyOffers);
module.exports = router;
