
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: ["admin", "recruiter", "candidate"],
      default: "candidate",
    },
    appliedOffers: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Offer" },
    ],
  },
  { timestamps: true }
);


module.exports = mongoose.model("User", userSchema);
