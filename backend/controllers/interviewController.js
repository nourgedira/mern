
const mongoose = require("mongoose");

const Interview = require("../models/Interview");
const Application = require("../models/Candidatures");
const { sendInterviewEmail } = require("../config/mailer");



const create = async (req, res) => {
    try {
        const data = req.body;

        if (!data.application || !data.date) {
            return res.status(400).json({
                message: "La candidature et la date sont obligatoires"
            });
        }

        const applicationData = await Application.findById(data.application)
            .populate("candidate", "name email")
            .populate("offer", "title company");

        if (!applicationData) {
            return res.status(404).json({
                message: "Candidature introuvable"
            });
        }

        const { candidate, offer } = applicationData;

        if (!candidate?.email || !offer) {
            return res.status(400).json({
                message: "Informations du candidat ou de l'offre introuvables"
            });
        }

        const interview = await Interview.create(data);

        try {
            await sendInterviewEmail(candidate, interview, offer);

            res.status(201).json({
                success: true,
                message: "Entretien planifié et email envoyé",
                emailSent: true,
                interview
            });

        } catch (emailError) {
            res.status(201).json({
                success: true,
                message: "Entretien planifié, mais email non envoyé",
                emailSent: false,
                interview
            });
        }

    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Erreur lors de la création de l'entretien"
        });
    }
};


const getByApplication = async (req, res) => {
    try {
        const interviews = await Interview.find({
            application: req.params.appId
        }).sort({ date: 1 });

        res.status(200).json(interviews);

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de la récupération des entretiens"
        });
    }
};




const update = async (req, res) => {
    try {
        const interview = await Interview.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!interview) {
            return res.status(404).json({
                message: "Entretien introuvable"
            });
        }

        res.status(200).json({
            message: "Entretien modifié avec succès",
            interview
        });

    } catch (err) {
        res.status(500).json({
            message: "Erreur lors de la modification"
        });
    }
};





const remove = async (req, res) => {
    try {
        const interview = await Interview.findByIdAndDelete(req.params.id);

        if (!interview) {
            return res.status(404).json({ message: "Entretien introuvable" });
        }

        res.status(200).json({ message: "Entretien supprimé avec succès" });

    } catch (err) {
        res.status(500).json({ message: "Erreur lors de la suppression" });
    }
};


module.exports = {
    create,
    getByApplication,
    update,
    remove
};
