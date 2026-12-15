// Importe Mongoose pour communiquer avec MongoDB.
const mongoose = require('mongoose');

// Se connecte à MongoDB à partir de l'URI définie dans .env.
const connectDB = async () => {
  try {
    // Ouvre la connexion et attend qu'elle soit établie.
    const conn = await mongoose.connect(process.env.MONGO_URI);
    // Confirme la connexion dans la console.
    console.log(`MongoDB connecté : ${conn.connection.host}`);
  } catch (err) {
    // Affiche la cause de l'échec.
    console.error('Erreur de connexion MongoDB :', err.message);
    // Arrête le processus : l'API ne peut pas fonctionner sans base.
    process.exit(1);
  }
};

// Exporte la fonction pour server.js.
module.exports = connectDB;