
const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    offer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Offer",
      required: true
    },

    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    message: {
      type: String,
      trim: true,
    },
 cv: {
      type: String,
    },

    lettreMotivation: {
      type: String,
    },

  

    status: {
      type: String,
      enum: ["en_attente", "retenue", "refusee"],
      default: "en_attente"
    }
  },
  {
    timestamps: true
  }
);
//postuler plusieurs fois à la même offre
applicationSchema.index(
  { offer: 1, candidate: 1 },
  { unique: true }
);

module.exports = mongoose.model("Application", applicationSchema);
