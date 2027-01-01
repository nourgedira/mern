
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

const Application = require("../models/Candidatures");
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


// 3. Candidatures d'une offre précise
const getOfferApplications = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.offerId);

    if (!offer) {
      return res.status(404).json({ message: "Offre non trouvée" });
    }

    if (
      offer.recruiter.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Action interdite" });
    }

    const applications = await Application.find({ offer: offer._id })
      .populate("candidate", "name email")
      .populate("offer", "title company type")
      .sort({ createdAt: -1 });

    res.status(200).json(applications);

  } catch (err) {
    res.status(500).json({ message: "Erreur lors de la récupération des candidatures" });
  }
};


// 4. Candidatures reçues par le recruteur
const getRecruiterApplications = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === "recruiter") {
      const offers = await Offer.find({ recruiter: req.user._id }).select("_id");
      filter.offer = { $in: offers.map(offer => offer._id) };
    } else if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Accès interdit" });
    }

    const applications = await Application.find(filter)
      .populate("candidate", "name email")
      .populate("offer", "title company type")
      .sort({ createdAt: -1 });

    res.status(200).json({
      total: applications.length,
      applications
    });

  } catch (err) {
    res.status(500).json({ message: "Erreur lors de la récupération des candidatures" });
  }
};



const createApplication = async (req, res) => {
    try {
        const { offerId } = req.params;

        if (req.user.role !== "candidate") {
            return res.status(403).json({
                message: "Seuls les candidats peuvent postuler"
            });
        }

        if (!req.files?.cv?.[0] || !req.files?.lettreMotivation?.[0]) {
            return res.status(400).json({
                message: "Le CV et la lettre de motivation sont obligatoires"
            });
        }

        const offer = await Offer.findById(offerId);

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable"
            });
        }

        if (offer.status !== "Ouverte") {
            return res.status(400).json({
                message: "Cette offre n'est plus disponible"
            });
        }

        const existing = await Application.findOne({
            offer: offerId,
            candidate: req.user._id
        });

        if (existing) {
            return res.status(400).json({
                message: "Vous avez déjà postulé à cette offre"
            });
        }

        const application = await Application.create({
            offer: offerId,
            candidate: req.user._id,
            message: req.body.message || "",
            cv: `uploads/cv/${req.files.cv[0].filename}`,
            lettreMotivation: `uploads/lettres/${req.files.lettreMotivation[0].filename}`,
            status: "en_attente"
        });

        res.status(201).json({
            message: "Candidature envoyée avec succès",
            application
        });

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de l'envoi de la candidature"
        });
    }
};


// 6. OUVRIR LE CV OU LA LETTRE DE MOTIVATION (PDF)

const openApplicationFile = async (req, res) => {
    try {
        const { id, type } = req.params;

        if (!["cv", "lettreMotivation"].includes(type)) {
            return res.status(400).json({
                message: "Type de document invalide"
            });
        }

        const application = await Application.findById(id)
            .populate("offer", "recruiter");

        if (!application) {
            return res.status(404).json({
                message: "Candidature introuvable"
            });
        }

        const isCandidate = application.candidate.toString() === req.user._id.toString();
        const isRecruiter = application.offer.recruiter.toString() === req.user._id.toString();
        const isAdmin = req.user.role === "admin";

        if (!isCandidate && !isRecruiter && !isAdmin) {
            return res.status(403).json({
                message: "Accès interdit"
            });
        }

        const filePath = path.resolve(__dirname, "..", application[type]);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "Fichier introuvable"
            });
        }

        res.sendFile(filePath);

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de l'ouverture du document"
        });
    }
};


const updateApplicationStatus = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate("offer");

    if (!application) {
      return res.status(404).json({ message: "Candidature non trouvée" });
    }

    if (!STATUTS.includes(req.body.status)) {
      return res.status(400).json({ message: "Statut invalide" });
    }

    if (
      application.offer.recruiter.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Action interdite" });
    }

    application.status = req.body.status;
    await application.save();

    res.status(200).json({
      message: "Statut mis à jour avec succès",
      application
    });

  } catch (err) {
    res.status(500).json({ message: "Erreur lors de la mise à jour" });
  }
};

const deleteApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ message: "Candidature non trouvée" });
    }

    if (
      application.candidate.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Action interdite" });
    }

    await User.findByIdAndUpdate(application.candidate, {
      $pull: { appliedOffers: application.offer }
    });

    await application.deleteOne();

    res.json({ message: "Candidature supprimée avec succès" });

  } catch (err) {
    res.status(500).json({ message: "Erreur lors de la suppression" });
  }
};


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
