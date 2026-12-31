
const Profile = require("../models/Profile");
const User = require("../models/User");

// Transformer les compétences en tableau
const parseSkills = (value) => {
  if (value === undefined) return undefined;

  if (Array.isArray(value)) {
    return value.map(s => String(s).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    return value.split(",").map(s => s.trim()).filter(Boolean);
  }

  return [];
};

// Transformer les tableaux envoyés par FormData
const parseArray = (value, fieldName) => {
  if (value === undefined) return undefined;

  try {
    const parsed = typeof value === "string"
      ? JSON.parse(value)
      : value;

    if (!Array.isArray(parsed)) {
      throw new Error("Format invalide");
    }

    return parsed;
  } catch {
    throw new Error(`Format invalide pour ${fieldName}.`);
  }
};

// Récupérer mon profil
const getMyProfile = async (req, res) => {
  try {
    let profile = await Profile.findOne({
      user: req.user._id
    }).populate("user", "name email role");

    if (!profile) {
      await Profile.create({ user: req.user._id });

      profile = await Profile.findOne({
        user: req.user._id
      }).populate("user", "name email role");
    }

    return res.status(200).json(profile);

  } catch (error) {
    console.error("GET PROFILE:", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération du profil."
    });
  }
};

// Créer mon profil
const createProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const existing = await Profile.findOne({ user: userId });

    if (existing) {
      return res.status(400).json({
        message: "Ce profil existe déjà."
      });
    }

    const profile = await Profile.create({
      user: userId,
      title: req.body.title || "",
      phone: req.body.phone || "",
      address: req.body.address || "",
      bio: req.body.bio || "",
      skills: parseSkills(req.body.skills) || [],
      experiences: parseArray(req.body.experiences, "experiences") || [],
      education: parseArray(req.body.education, "education") || [],
      languages: parseArray(req.body.languages, "languages") || [],
      photo: req.files?.photo?.[0]
        ? `/uploads/profiles/${req.files.photo[0].filename}`
        : "",
      cvLink: req.files?.cv?.[0]
        ? `/uploads/profiles/${req.files.cv[0].filename}`
        : ""
    });

    const result = await Profile.findById(profile._id)
      .populate("user", "name email role");

    return res.status(201).json({
      message: "Profil créé avec succès.",
      profile: result
    });

  } catch (error) {
    console.error("CREATE PROFILE:", error);

    return res.status(500).json({
      message: error.message || "Erreur lors de la création du profil."
    });
  }
};

// Modifier mon profil
const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "Utilisateur introuvable."
      });
    }

    let profile = await Profile.findOne({ user: userId });

    if (!profile) {
      profile = new Profile({ user: userId });
    }

    // Nom et prénom
    if (
      req.body.firstName !== undefined ||
      req.body.lastName !== undefined
    ) {
      const parts = (user.name || "").trim().split(/\s+/);

      const firstName = req.body.firstName !== undefined
        ? req.body.firstName.trim()
        : parts[0] || "";

      const lastName = req.body.lastName !== undefined
        ? req.body.lastName.trim()
        : parts.slice(1).join(" ");

      user.name = `${firstName} ${lastName}`.trim();

      await user.save();
    }

    // Informations personnelles
    const simpleFields = [
      "title",
      "phone",
      "address",
      "bio"
    ];

    simpleFields.forEach(field => {
      if (req.body[field] !== undefined) {
        profile[field] = req.body[field];
      }
    });

    // Compétences
    const skills = parseSkills(req.body.skills);

    if (skills !== undefined) {
      profile.skills = skills;
    }

    // Expériences
    const experiences = parseArray(
      req.body.experiences,
      "experiences"
    );

    if (experiences !== undefined) {
      profile.experiences = experiences;
    }

    // Formations
    const education = parseArray(
      req.body.education,
      "education"
    );

    if (education !== undefined) {
      profile.education = education;
    }

    // Langues
    const languages = parseArray(
      req.body.languages,
      "languages"
    );

    if (languages !== undefined) {
      profile.languages = languages;
    }

    // Photo : ne remplacer que si une nouvelle photo est envoyée
    if (req.files?.photo?.[0]) {
      profile.photo =
        `/uploads/profiles/${req.files.photo[0].filename}`;
    }

    // CV : ne remplacer que si un nouveau CV est envoyé
    if (req.files?.cv?.[0]) {
      profile.cvLink =
        `/uploads/profiles/${req.files.cv[0].filename}`;
    }

    await profile.save();

    const updatedProfile = await Profile.findById(profile._id)
      .populate("user", "name email role");

    return res.status(200).json({
      message: "Profil mis à jour avec succès.",
      profile: updatedProfile
    });

  } catch (error) {
    console.error("UPDATE PROFILE:", error);

    return res.status(400).json({
      message: error.message || "Erreur lors de la modification du profil."
    });
  }
};

// Supprimer mon profil
const deleteProfile = async (req, res) => {
  try {
    const profile = await Profile.findOneAndDelete({
      user: req.user._id
    });

    if (!profile) {
      return res.status(404).json({
        message: "Profil introuvable."
      });
    }

    return res.status(200).json({
      message: "Profil supprimé avec succès."
    });

  } catch (error) {
    console.error("DELETE PROFILE:", error);

    return res.status(500).json({
      message: "Erreur lors de la suppression du profil."
    });
  }
};

module.exports = {
  getMyProfile,
  createProfile,
  updateProfile,
  deleteProfile
};
