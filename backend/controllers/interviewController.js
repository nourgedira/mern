
const mongoose = require("mongoose");

const Interview = require("../models/Interview");
const Application = require("../models/Application");
const { sendInterviewEmail } = require("../config/mailer");

// ========================================
// 1. Créer un entretien + envoyer un email
// ========================================
const create = async (req, res) => {
    try {
        const { application, date, location } = req.body;

        // Vérifier les champs obligatoires
        if (!application || !date) {
            return res.status(400).json({
                message: "La candidature et la date sont obligatoires"
            });
        }

        // Vérifier l'identifiant de la candidature
        if (!mongoose.Types.ObjectId.isValid(application)) {
            return res.status(400).json({
                message: "Identifiant de candidature invalide"
            });
        }

        // Vérifier la date
        const interviewDate = new Date(date);

        if (isNaN(interviewDate.getTime())) {
            return res.status(400).json({
                message: "Date d'entretien invalide"
            });
        }

        // Récupérer la candidature, le candidat et l'offre
        const applicationData = await Application.findById(application)
            .populate("candidate", "name email")
            .populate("offer", "title company");

        if (!applicationData) {
            return res.status(404).json({
                message: "Candidature introuvable"
            });
        }

        const candidate = applicationData.candidate;
        const offer = applicationData.offer;

        if (!candidate || !candidate.email) {
            return res.status(400).json({
                message: "Email du candidat introuvable"
            });
        }

        if (!offer) {
            return res.status(404).json({
                message: "Offre introuvable"
            });
        }

        // Enregistrer l'entretien
        const interview = await Interview.create({
            application,
            date: interviewDate,
            location
        });

        // Envoyer l'email au candidat
        try {
            await sendInterviewEmail(candidate, interview, offer);

            console.log("Email envoyé à :", candidate.email);

            return res.status(201).json({
                success: true,
                message: "Entretien planifié et email envoyé au candidat",
                emailSent: true,
                interview
            });

        } catch (emailError) {
            console.error("Erreur envoi email :", emailError);

            return res.status(201).json({
                success: true,
                message: "Entretien planifié, mais l'email n'a pas pu être envoyé",
                emailSent: false,
                interview
            });
        }

    } catch (err) {
        console.error("Erreur création entretien :", err);

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la création de l'entretien"
        });
    }
};


// ========================================
// 2. Récupérer les entretiens d'une candidature
// ========================================
const getByApplication = async (req, res) => {
    try {
        const { appId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(appId)) {
            return res.status(400).json({
                message: "Identifiant de candidature invalide"
            });
        }

        const interviews = await Interview.find({
            application: appId
        }).sort({ date: 1 });

        return res.status(200).json(interviews);

    } catch (err) {
        console.error("Erreur récupération entretiens :", err);

        return res.status(500).json({
            message: "Erreur lors de la récupération des entretiens"
        });
    }
};


// ========================================
// 3. Récupérer les entretiens du candidat connecté
// ========================================
const getMine = async (req, res) => {
    try {
        const interviews = await Interview.find()
            .populate({
                path: "application",
                match: { candidate: req.user._id },
                populate: {
                    path: "offer",
                    select: "title company"
                }
            })
            .sort({ date: 1 });

        const myInterviews = interviews.filter(
            interview => interview.application
        );

        return res.status(200).json(myInterviews);

    } catch (err) {
        console.error("Erreur récupération entretiens candidat :", err);

        return res.status(500).json({
            message: "Erreur lors de la récupération de vos entretiens"
        });
    }
};


// ========================================
// 4. Modifier un entretien
// ========================================
const update = async (req, res) => {
    try {
        const { id } = req.params;
        const { date, location } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant d'entretien invalide"
            });
        }

        // Vérifier les champs à modifier
        const updateData = {};

        if (date !== undefined) {
            const interviewDate = new Date(date);

            if (isNaN(interviewDate.getTime())) {
                return res.status(400).json({
                    message: "Date d'entretien invalide"
                });
            }

            updateData.date = interviewDate;
        }

        if (location !== undefined) {
            updateData.location = location;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "Aucune donnée à modifier"
            });
        }

        const interview = await Interview.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!interview) {
            return res.status(404).json({
                message: "Entretien introuvable"
            });
        }

        return res.status(200).json({
            message: "Entretien modifié avec succès",
            interview
        });

    } catch (err) {
        console.error("Erreur modification entretien :", err);

        return res.status(500).json({
            message: "Erreur lors de la modification de l'entretien"
        });
    }
};


// ========================================
// 5. Supprimer un entretien
// ========================================
const remove = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Identifiant d'entretien invalide"
            });
        }

        const interview = await Interview.findByIdAndDelete(id);

        if (!interview) {
            return res.status(404).json({
                message: "Entretien introuvable"
            });
        }

        return res.status(200).json({
            message: "Entretien supprimé avec succès"
        });

    } catch (err) {
        console.error("Erreur suppression entretien :", err);

        return res.status(500).json({
            message: "Erreur lors de la suppression de l'entretien"
        });
    }
};


// ========================================
// 6. Exporter les fonctions
// ========================================
module.exports = {
    create,
    getByApplication,
    getMine,
    update,
    remove
};
