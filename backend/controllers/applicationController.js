
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

const Application = require("../models/Application");
const Offer = require("../models/Offer");
const User = require("../models/User");

const STATUTS = ["en_attente", "retenue", "refusee"];


const getAllApplications = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Accès réservé à l'administrateur"
            });
        }

        const applications = await Application.find()
            .populate("offer", "title company type status")
            .populate("candidate", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: applications.length,
            applications
        });

    } catch (err) {
        console.error("Erreur getAllApplications :", err);

        return res.status(500).json({
            message: "Erreur lors de la récupération des candidatures"
        });
    }
};


// =====================================================
// 2. Mes candidatures (CANDIDAT)
// =====================================================
const getMyApplications = async (req, res) => {
    try {
        const applications = await Application.find({
            candidate: req.user._id
        })
            .populate("offer", "title company type status")
            .sort({ createdAt: -1 });

        return res.status(200).json(applications);

    } catch (err) {
        console.error("Erreur getMyApplications :", err);

        return res.status(500).json({
            message: err.message
        });
    }
};


// =====================================================
// 3. Candidatures d'une offre précise
// =====================================================
const getOfferApplications = async (req, res) => {
    try {
        const { offerId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(offerId)) {
            return res.status(400).json({
                message: "Identifiant de l'offre invalide"
            });
        }

        const offer = await Offer.findById(offerId);

        if (!offer) {
            return res.status(404).json({
                message: "Offre non trouvée"
            });
        }

        const isOwner =
            offer.recruiter &&
            offer.recruiter.toString() === req.user._id.toString();

        if (!isOwner && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Action interdite"
            });
        }

        const applications = await Application.find({
            offer: offer._id
        })
            .populate("candidate", "name email")
            .populate("offer", "title company type")
            .sort({ createdAt: -1 });

        return res.status(200).json(applications);

    } catch (err) {
        console.error("Erreur getOfferApplications :", err);

        return res.status(500).json({
            message: err.message
        });
    }
};


// =====================================================
// 4. Candidatures reçues par le recruteur
// =====================================================
const getRecruiterApplications = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "admin") {
            filter = {};

        } else if (req.user.role === "recruiter") {

            const offers = await Offer.find({
                recruiter: req.user._id
            }).select("_id");

            const offerIds = offers.map(offer => offer._id);

            filter.offer = {
                $in: offerIds
            };

        } else {
            return res.status(403).json({
                message: "Accès réservé aux recruteurs"
            });
        }

        const applications = await Application.find(filter)
            .populate("candidate", "name email")
            .populate("offer", "title company type")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: applications.length,
            applications
        });

    } catch (err) {
        console.error("Erreur getRecruiterApplications :", err);

        return res.status(500).json({
            message: err.message
        });
    }
};


// =====================================================
// 5. Postuler à une offre
// =====================================================
const createApplication = async (req, res) => {
    try {
        if (req.user.role !== "candidate") {
            return res.status(403).json({
                message: "Seuls les candidats peuvent postuler"
            });
        }

        const { offerId } = req.params;
        const { message } = req.body;

        if (!mongoose.Types.ObjectId.isValid(offerId)) {
            return res.status(400).json({
                message: "Identifiant de l'offre invalide"
            });
        }

        if (
            !req.files ||
            !req.files.cv ||
            !req.files.cv[0] ||
            !req.files.lettreMotivation ||
            !req.files.lettreMotivation[0]
        ) {
            return res.status(400).json({
                message: "Le CV et la lettre de motivation sont obligatoires"
            });
        }

        const offer = await Offer.findById(offerId);

        if (!offer) {
            return res.status(404).json({
                message: "Offre non trouvée"
            });
        }

        if (offer.status !== "Ouverte") {
            return res.status(400).json({
                message: "Cette offre n'est plus disponible"
            });
        }

        if (
            offer.recruiter &&
            offer.recruiter.toString() === req.user._id.toString()
        ) {
            return res.status(400).json({
                message: "Vous ne pouvez pas postuler à votre propre offre"
            });
        }

        const existingApplication = await Application.findOne({
            offer: offer._id,
            candidate: req.user._id
        });

        if (existingApplication) {
            return res.status(400).json({
                message: "Vous avez déjà postulé à cette offre"
            });
        }

        const nouvelle = await Application.create({
            offer: offer._id,
            candidate: req.user._id,
            message: message || "",

            cv: path.posix.join(
                "uploads",
                "cv",
                req.files.cv[0].filename
            ),

            lettreMotivation: path.posix.join(
                "uploads",
                "lettres",
                req.files.lettreMotivation[0].filename
            ),

            status: "en_attente"
        });

        await User.findByIdAndUpdate(req.user._id, {
            $addToSet: {
                appliedOffers: offer._id
            }
        });

        const complete = await Application.findById(nouvelle._id)
            .populate("offer", "title company type")
            .populate("candidate", "name email");

        return res.status(201).json({
            message: "Candidature envoyée avec succès",
            application: complete
        });

    } catch (err) {
        console.error("Erreur createApplication :", err);

        if (err.code === 11000) {
            return res.status(400).json({
                message: "Vous avez déjà postulé à cette offre"
            });
        }

        if (
            err.name === "ValidationError" ||
            err.name === "MulterError"
        ) {
            return res.status(400).json({
                message: err.message
            });
        }

        return res.status(500).json({
            message: "Erreur lors de l'envoi de la candidature"
        });
    }
};


// =====================================================
// 6. OUVRIR LE CV OU LA LETTRE DE MOTIVATION (PDF)
// =====================================================
const openApplicationFile = async (req, res) => {
    try {
        const { id, type } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant de candidature invalide"
            });
        }

        if (!["cv", "lettreMotivation"].includes(type)) {
            return res.status(400).json({
                message: "Type de document invalide"
            });
        }

        const application = await Application.findById(id)
            .populate("offer", "recruiter")
            .populate("candidate", "_id");

        if (!application) {
            return res.status(404).json({
                message: "Candidature introuvable"
            });
        }

        const isCandidate =
            application.candidate &&
            application.candidate._id.toString() === req.user._id.toString();

        const isRecruiter =
            application.offer &&
            application.offer.recruiter &&
            application.offer.recruiter.toString() === req.user._id.toString();

        const isAdmin = req.user.role === "admin";

        if (!isCandidate && !isRecruiter && !isAdmin) {
            return res.status(403).json({
                message: "Vous n'avez pas le droit d'accéder à ce document"
            });
        }

        const filePath = application[type];

        if (!filePath) {
            return res.status(404).json({
                message: "Aucun document disponible"
            });
        }

        const uploadsDirectory = path.resolve(
            __dirname,
            "../uploads"
        );

        const absolutePath = path.resolve(
            __dirname,
            "..",
            filePath
        );

        if (!absolutePath.startsWith(uploadsDirectory + path.sep)) {
            return res.status(403).json({
                message: "Chemin de fichier non autorisé"
            });
        }

        if (
            !fs.existsSync(absolutePath) ||
            !fs.statSync(absolutePath).isFile()
        ) {
            return res.status(404).json({
                message: "Fichier introuvable sur le serveur"
            });
        }

        res.setHeader("Content-Type", "application/pdf");

        res.setHeader(
            "Content-Disposition",
            `inline; filename="${path.basename(absolutePath)}"`
        );

        res.setHeader("X-Content-Type-Options", "nosniff");

        return res.sendFile(absolutePath, (err) => {
            if (err) {
                console.error("Erreur envoi PDF :", err);

                if (!res.headersSent) {
                    res.status(500).json({
                        message: "Erreur lors de l'envoi du document"
                    });
                }
            }
        });

    } catch (err) {
        console.error("Erreur openApplicationFile :", err);

        if (!res.headersSent) {
            return res.status(500).json({
                message: "Impossible d'ouvrir le document"
            });
        }
    }
};


// =====================================================
// 7. Modifier le statut d'une candidature
// =====================================================
const updateApplicationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant de candidature invalide"
            });
        }

        if (!STATUTS.includes(status)) {
            return res.status(400).json({
                message: "Statut invalide. Valeurs autorisées : en_attente, retenue, refusee"
            });
        }

        const application = await Application.findById(id)
            .populate("offer");

        if (!application) {
            return res.status(404).json({
                message: "Candidature non trouvée"
            });
        }

        const isOwner =
            application.offer &&
            application.offer.recruiter &&
            application.offer.recruiter.toString() === req.user._id.toString();

        if (!isOwner && req.user.role !== "admin") {
            return res.status(403).json({
                message: "Action interdite"
            });
        }

        application.status = status;

        await application.save();

        const updated = await Application.findById(application._id)
            .populate("candidate", "name email")
            .populate("offer", "title company type");

        return res.status(200).json({
            message: "Statut mis à jour avec succès",
            application: updated
        });

    } catch (err) {
        console.error("Erreur updateApplicationStatus :", err);

        return res.status(500).json({
            message: err.message
        });
    }
};


// =====================================================
// 8. Supprimer une candidature
// =====================================================
const deleteApplication = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant de candidature invalide"
            });
        }

        const application = await Application.findById(id);

        if (!application) {
            return res.status(404).json({
                message: "Candidature non trouvée"
            });
        }

        const isCandidate =
            application.candidate.toString() === req.user._id.toString();

        const isAdmin = req.user.role === "admin";

        if (!isCandidate && !isAdmin) {
            return res.status(403).json({
                message: "Action interdite"
            });
        }

        await User.findByIdAndUpdate(application.candidate, {
            $pull: {
                appliedOffers: application.offer
            }
        });

        await application.deleteOne();

        return res.status(200).json({
            message: "Candidature retirée avec succès"
        });

    } catch (err) {
        console.error("Erreur deleteApplication :", err);

        return res.status(500).json({
            message: err.message
        });
    }
};


// =====================================================
// 9. EXPORTER LES FONCTIONS
// =====================================================
module.exports = {
    getAllApplications,
    getMyApplications,
    getOfferApplications,
    getRecruiterApplications,
    createApplication,
    openApplicationFile,
    updateApplicationStatus,
    deleteApplication
};
