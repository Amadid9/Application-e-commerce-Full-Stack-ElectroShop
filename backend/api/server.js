// Charge les variables du fichier .env dans process.env.
require('dotenv').config();
// Importe l'application Express configurée.
const app = require('./app');
// Importe la fonction de connexion à MongoDB.
const connectDB = require('./src/config/db');

// Lit le port depuis .env, ou utilise 3000 par défaut.
const PORT = process.env.PORT || 3000;

// Démarre l'écoute seulement après une connexion réussie à la base.
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
  });
});