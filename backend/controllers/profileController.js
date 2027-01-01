
const Profile = require("../models/Profile");
const User = require("../models/User");

// Transformer les compétences en tableau
const parseSkills = (value) => {
    if (!value) return [];

    if (typeof value === "string") {
        return value.split(",").map(s => s.trim());
    }

    return value;
};

const getMyProfile = async (req, res) => {
    try {
        let profile = await Profile.findOne({ user: req.user._id })
            .populate("user", "name email role");

        if (!profile) {
            profile = await Profile.create({ user: req.user._id });
        }

        res.status(200).json(profile);

    } catch (error) {
        res.status(500).json({
            message: "Erreur lors de la récupération du profil"
        });
    }
};

const createProfile = async (req, res) => {
    try {
        const userId = req.user._id;

        const existing = await Profile.findOne({ user: userId });

        if (existing) {
            return res.status(400).json({
                message: "Ce profil existe déjà"
            });
        }

        const profile = await Profile.create({
            ...req.body,
            user: userId,
            photo: req.files?.photo?.[0]
                ? `/uploads/profiles/${req.files.photo[0].filename}`
                : "",
            cvLink: req.files?.cv?.[0]
                ? `/uploads/profiles/${req.files.cv[0].filename}`
                : ""
        });

        res.status(201).json({
            message: "Profil créé avec succès",
            profile
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur lors de la création du profil"
        });
    }
};


const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "Utilisateur introuvable"
            });
        }

        let profile = await Profile.findOne({ user: user._id });

        if (!profile) {
            profile = new Profile({ user: user._id });
        }

        // Modifier le nom et le prénom
        if (req.body.firstName || req.body.lastName) {
            const parts = user.name.split(" ");

            user.name =
                (req.body.firstName || parts[0]) + " " +
                (req.body.lastName || parts.slice(1).join(" "));

            await user.save();
        }

        // Modifier les informations personnelles
        profile.title = req.body.title ?? profile.title;
        profile.phone = req.body.phone ?? profile.phone;
        profile.address = req.body.address ?? profile.address;
        profile.bio = req.body.bio ?? profile.bio;

        // Modifier les autres informations
        if (req.body.skills !== undefined) {
            profile.skills = parseSkills(req.body.skills);
        }

        if (req.body.experiences !== undefined) {
            profile.experiences = parseArray(req.body.experiences, "experiences");
        }

        if (req.body.education !== undefined) {
            profile.education = parseArray(req.body.education, "education");
        }

        if (req.body.languages !== undefined) {
            profile.languages = parseArray(req.body.languages, "languages");
        }

        // Modifier la photo et le CV
        if (req.files?.photo?.[0]) {
            profile.photo = `/uploads/profiles/${req.files.photo[0].filename}`;
        }

        if (req.files?.cv?.[0]) {
            profile.cvLink = `/uploads/profiles/${req.files.cv[0].filename}`;
        }

        await profile.save();

        res.status(200).json({
            message: "Profil modifié avec succès",
            profile
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};


const deleteProfile = async (req, res) => {
    try {
        const profile = await Profile.findOneAndDelete({
            user: req.user._id
        });

        if (!profile) {
            return res.status(404).json({
                message: "Profil introuvable"
            });
        }

        res.status(200).json({
            message: "Profil supprimé avec succès"
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur lors de la suppression du profil"
        });
    }
};


module.exports = {
  getMyProfile,
  createProfile,
  updateProfile,
  deleteProfile
};
