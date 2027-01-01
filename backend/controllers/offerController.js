
const mongoose = require("mongoose");

const Offer = require("../models/Offer");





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


const getOffer = async (req, res) => {
    try {
        const offer = await Offer.findById(req.params.id)
            .populate("recruiter", "name email");

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable"
            });
        }

        res.status(200).json(offer);

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de la récupération de l'offre"
        });
    }
};



const createOffer = async (req, res) => {
    try {
        const offer = await Offer.create({
            ...req.body,
            recruiter: req.user._id
        });

        res.status(201).json({
            message: "Offre créée avec succès",
            offer
        });

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de la création de l'offre"
        });
    }
};

const updateOffer = async (req, res) => {
    try {
        const offer = await Offer.findById(req.params.id);

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable"
            });
        }

        if (!canModify(offer, req.user)) {
            return res.status(403).json({
                message: "Vous ne pouvez pas modifier cette offre"
            });
        }

        Object.assign(offer, req.body);

        await offer.save();

        res.status(200).json({
            message: "Offre modifiée avec succès",
            offer
        });

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de la modification de l'offre"
        });
    }
};




const deleteOffer = async (req, res) => {
    try {
        const offer = await Offer.findById(req.params.id);

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable"
            });
        }

        if (!canModify(offer, req.user)) {
            return res.status(403).json({
                message: "Vous ne pouvez pas supprimer cette offre"
            });
        }

        await offer.deleteOne();

        res.status(200).json({
            message: "Offre supprimée avec succès"
        });

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de la suppression de l'offre"
        });
    }
};

const getMyOffers = async (req, res) => {
    try {
        const offers = await Offer.find({
            recruiter: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            total: offers.length,
            offers
        });

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de la récupération de vos offres"
        });
    }
};



module.exports = {
    getOffers,
    getOffer,
    createOffer,
    updateOffer,
    deleteOffer,
    getMyOffers
};
