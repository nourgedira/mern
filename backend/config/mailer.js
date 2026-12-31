
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendInterviewEmail = async (candidate, interview, offer) => {
  await transporter.sendMail({
    from: `"Recrutement" <${process.env.EMAIL_USER}>`,
    to: candidate.email,
    subject: "Confirmation de votre entretien",
    html: `
      <h2>Bonjour ${candidate.name || "Candidat"},</h2>
      <p>Votre entretien a été planifié avec succès.</p>

      <h3>Informations de l'entretien :</h3>
      <p><b>Offre :</b> ${offer.title}</p>
      <p><b>Date :</b> ${interview.date}</p>
      <p><b>Heure :</b> ${interview.time}</p>
      <p><b>Type :</b> ${interview.type}</p>
      <p><b>Lieu / Lien :</b> ${interview.location || interview.meetingLink || "À préciser"}</p>

      <p>Merci de votre disponibilité.</p>
      <p>Cordialement,<br>L'équipe de recrutement</p>
    `
  });
};

module.exports = { sendInterviewEmail };
