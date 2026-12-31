
const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI;

        if (!uri) {
            throw new Error("MONGO_URI est manquant dans le fichier .env");
        }

        await mongoose.connect(uri, {
            autoIndex: true
        });

        console.log('Connexion à MongoDB Atlas réussie !');

    } catch (error) {
        console.error('Erreur de connexion MongoDB :', error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
