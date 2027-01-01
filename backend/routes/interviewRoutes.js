const router = require("express").Router();
const interviewController = require("../controllers/interviewController");
const { protect, authorize } = require("../middlewares/auth");

router.use(protect, authorize("recruiter", "admin"));
router.post("/", interviewController.create);
router.get("/application/:appId", interviewController.getByApplication);
router.put("/:id", interviewController.update);
router.delete("/:id", interviewController.remove);

module.exports = router;