
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Profile = require("../models/Profile");

// ========================================
// Fonctions utilitaires
// ========================================

// Générer un token JWT
const signToken = (id) => {
    return jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

// Préparer les informations utilisateur
const userData = (user) => {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
    };
};


// ========================================
// 1. Inscription d'un utilisateur
// ========================================
const register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Vérifier les champs obligatoires
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Tous les champs sont obligatoires"
            });
        }

        // Vérifier si l'email existe déjà
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "Email déjà utilisé"
            });
        }

        // Empêcher la création d'un administrateur via l'inscription
        const safeRole = role === "recruiter"
            ? "recruiter"
            : "candidate";

        // Créer l'utilisateur
        const user = await User.create({
            name,
            email,
            password,
            role: safeRole
        });

        // Créer automatiquement son profil
        await Profile.create({
            user: user._id
        });

        console.log("Utilisateur inscrit :", user.email);

        return res.status(201).json({
            success: true,
            message: "Inscription réussie",
            token: signToken(user._id),
            user: userData(user)
        });

    } catch (err) {
        console.error("Erreur inscription :", err);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de l'inscription"
        });
    }
};


// ========================================
// 2. Connexion d'un utilisateur
// ========================================
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Vérifier les champs obligatoires
        if (!email || !password) {
            return res.status(400).json({
                message: "Email et mot de passe obligatoires"
            });
        }

        // Rechercher l'utilisateur
        const user = await User.findOne({ email });

        // Vérifier l'email et le mot de passe
        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect"
            });
        }

        console.log("Connexion réussie :", user.email);

        return res.status(200).json({
            success: true,
            message: "Connexion réussie",
            token: signToken(user._id),
            user: userData(user)
        });

    } catch (err) {
        console.error("Erreur connexion :", err);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la connexion"
        });
    }
};


// ========================================
// 3. Récupérer le profil de l'utilisateur connecté
// ========================================
const getMe = async (req, res) => {
    try {
        const profile = await Profile.findOne({
            user: req.user._id
        }).populate("user", "-password");

        if (!profile) {
            return res.status(404).json({
                message: "Profil introuvable"
            });
        }

        return res.status(200).json(profile);

    } catch (err) {
        console.error("Erreur récupération profil :", err);

        return res.status(500).json({
            message: "Erreur lors de la récupération du profil"
        });
    }
};


// ========================================
// 4. Modifier le profil de l'utilisateur connecté
// ========================================
const updateMe = async (req, res) => {
    try {
        const { bio, title, phone, skills, cvLink } = req.body;

        // Préparer les données à modifier
        const updateData = {};

        if (bio !== undefined) updateData.bio = bio;
        if (title !== undefined) updateData.title = title;
        if (phone !== undefined) updateData.phone = phone;
        if (skills !== undefined) updateData.skills = skills;
        if (cvLink !== undefined) updateData.cvLink = cvLink;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "Aucune donnée à modifier"
            });
        }

        // Modifier ou créer le profil
        const profile = await Profile.findOneAndUpdate(
            { user: req.user._id },
            { $set: updateData },
            {
                new: true,
                upsert: true,
                runValidators: true
            }
        ).populate("user", "-password");

        console.log("Profil modifié :", req.user._id);

        return res.status(200).json({
            message: "Profil modifié avec succès",
            profile
        });

    } catch (err) {
        console.error("Erreur modification profil :", err);

        return res.status(500).json({
            message: "Erreur lors de la modification du profil"
        });
    }
};


// ========================================
// 5. Exporter les fonctions
// ========================================
module.exports = {
    register,
    login,
    getMe,
    updateMe
};
