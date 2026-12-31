
const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    company: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    requirements: {
  type: [String],
  default: []
},

    type: {
      type: String,
      enum: ["Stage", "PFE", "Emploi", "Alternance"],
    },

    location: {
      type: String,
    },

    workMode: {
      type: String,
      enum: ["Présentiel", "Distanciel", "Hybride"],
      default: "Présentiel"
    },

    duration: {
      type: String,
      default: ""
    },

    salary: {
      type: String,
      default: ""
    },

    deadline: {
      type: Date
    },

    status: {
      type: String,
      enum: ["Ouverte", "Fermée", "En attente"],
      default: "Ouverte"
    },

    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Offer", offerSchema);
