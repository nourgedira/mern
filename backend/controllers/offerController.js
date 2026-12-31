
const mongoose = require("mongoose");

const Offer = require("../models/Offer");


// =====================================================
// Vérifier si l'utilisateur peut modifier ou supprimer une offre
// =====================================================
const canModify = (offer, user) => {
    if (!offer || !user) return false;

    return (
        offer.recruiter &&
        offer.recruiter.toString() === user._id.toString() ||
        user.role === "admin"
    );
};


// =====================================================
// 1. Récupérer toutes les offres
// =====================================================
const getOffers = async (req, res) => {
    try {
        const { search, type, mine } = req.query;

        const filter = {};

        if (type) {
            filter.type = type;
        }

        if (search && search.trim()) {
            filter.$or = [
                { title: { $regex: search.trim(), $options: "i" } },
                { company: { $regex: search.trim(), $options: "i" } },
                { location: { $regex: search.trim(), $options: "i" } }
            ];
        }

        if (mine === "true") {
            if (!req.user) {
                return res.status(401).json({
                    message: "Vous devez être connecté."
                });
            }

            if (req.user.role === "recruiter") {
                filter.recruiter = req.user._id;

            } else if (req.user.role !== "admin") {
                return res.status(403).json({
                    message: "Accès interdit."
                });
            }
        }

        const offers = await Offer.find(filter)
            .populate("recruiter", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json(offers);

    } catch (err) {
        console.error("Erreur getOffers :", err);

        return res.status(500).json({
            message: "Erreur lors de la récupération des offres.",
            error: err.message
        });
    }
};


// =====================================================
// 2. Récupérer une offre par ID
// =====================================================
const getOffer = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant de l'offre invalide."
            });
        }

        const offer = await Offer.findById(id)
            .populate("recruiter", "name email");

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable."
            });
        }

        return res.status(200).json(offer);

    } catch (err) {
        console.error("Erreur getOffer :", err);

        return res.status(500).json({
            message: "Erreur lors de la récupération de l'offre."
        });
    }
};


// =====================================================
// 3. Créer une offre
// =====================================================
const createOffer = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Vous devez être connecté."
            });
        }

        if (req.user.role !== "recruiter" && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Seuls les recruteurs et les administrateurs peuvent créer une offre."
            });
        }

        const offer = await Offer.create({
            ...req.body,
            recruiter: req.user._id
        });

        const complete = await Offer.findById(offer._id)
            .populate("recruiter", "name email");

        return res.status(201).json({
            message: "Offre créée avec succès.",
            offer: complete
        });

    } catch (err) {
        console.error("Erreur createOffer :", err);

        if (err.name === "ValidationError") {
            return res.status(400).json({
                message: err.message
            });
        }

        return res.status(500).json({
            message: "Erreur lors de la création de l'offre."
        });
    }
};


// =====================================================
// 4. Modifier une offre
// =====================================================
const updateOffer = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant de l'offre invalide."
            });
        }

        const offer = await Offer.findById(id);

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable."
            });
        }

        if (!canModify(offer, req.user)) {
            return res.status(403).json({
                message: "Vous ne pouvez pas modifier cette offre."
            });
        }

        const allowedFields = [
            "title",
            "company",
            "description",
            "requirements",
            "type",
            "location",
            "workMode",
            "experience",
            "salary",
            "numberOfPositions",
            "deadline"
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                offer[field] = req.body[field];
            }
        });

        await offer.save();

        const updated = await Offer.findById(offer._id)
            .populate("recruiter", "name email");

        return res.status(200).json({
            message: "Offre modifiée avec succès.",
            offer: updated
        });

    } catch (err) {
        console.error("Erreur updateOffer :", err);

        if (err.name === "ValidationError") {
            return res.status(400).json({
                message: err.message
            });
        }

        return res.status(500).json({
            message: "Erreur lors de la modification de l'offre."
        });
    }
};


// =====================================================
// 5. Supprimer une offre
// =====================================================
const deleteOffer = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant de l'offre invalide."
            });
        }

        const offer = await Offer.findById(id);

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable."
            });
        }

        if (!canModify(offer, req.user)) {
            return res.status(403).json({
                message: "Vous ne pouvez pas supprimer cette offre."
            });
        }

        await offer.deleteOne();

        return res.status(200).json({
            message: "Offre supprimée avec succès."
        });

    } catch (err) {
        console.error("Erreur deleteOffer :", err);

        return res.status(500).json({
            message: "Erreur lors de la suppression de l'offre."
        });
    }
};


// =====================================================
// 6. Récupérer les offres du recruteur connecté
// =====================================================
const getMyOffers = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Vous devez être connecté."
            });
        }

        const offers = await Offer.find({
            recruiter: req.user._id
        })
            .populate("recruiter", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: offers.length,
            offers
        });

    } catch (err) {
        console.error("Erreur getMyOffers :", err);

        return res.status(500).json({
            message: "Erreur lors de la récupération de vos offres."
        });
    }
};


// =====================================================
// 7. EXPORTER LES FONCTIONS
// =====================================================
module.exports = {
    getOffers,
    getOffer,
    createOffer,
    updateOffer,
    deleteOffer,
    getMyOffers
};
