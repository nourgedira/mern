
const mongoose = require("mongoose");

// Expériences professionnelles
const experienceSchema = new mongoose.Schema({
  position: {
    type: String,
    required: true,
    trim: true
  },
  company: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    default: ""
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    default: null
  },
  currentlyWorking: {
    type: Boolean,
    default: false
  },
  description: {
    type: String,
    default: ""
  }
});

// Formations
const educationSchema = new mongoose.Schema({
  degree: {
    type: String,
    required: true
  },
  school: {
    type: String,
    required: true
  },
  field: {
    type: String,
    default: ""
  },
  startDate: Date,
  endDate: Date,
  description: {
    type: String,
    default: ""
  }
});

// Langues
const languageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  level: {
    type: String,
    enum: [
      "Débutant",
      "Élémentaire",
      "Intermédiaire",
      "Avancé",
      "Courant",
      "Natif"
    ],
    default: "Intermédiaire"
  }
});

const profileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    title: {
      type: String,
      default: ""
    },

    phone: {
      type: String,
      default: ""
    },

    address: {
      type: String,
      default: ""
    },

    photo: {
      type: String,
      default: ""
    },

    bio: {
      type: String,
      default: ""
    },

    cvLink: {
      type: String,
      default: ""
    },

    skills: {
      type: [String],
      default: []
    },

    experiences: {
      type: [experienceSchema],
      default: []
    },

    education: {
      type: [educationSchema],
      default: []
    },

    languages: {
      type: [languageSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Profile", profileSchema);
