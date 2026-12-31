
const express = require("express");
const router = express.Router();

const {
  getMyProfile,
  createProfile,
  updateProfile,
  deleteProfile
} = require("../controllers/profileController");

const { protect } = require("../middlewares/auth");
const upload = require("../middlewares/upload");

router.get("/", protect, getMyProfile);

router.post(
  "/",
  protect,
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "cv", maxCount: 1 }
  ]),
  createProfile
);

router.put(
  "/",
  protect,
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "cv", maxCount: 1 }
  ]),
  updateProfile
);

router.delete("/", protect, deleteProfile);

module.exports = router;
