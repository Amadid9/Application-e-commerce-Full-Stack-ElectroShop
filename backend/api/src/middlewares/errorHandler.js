// Gère toutes les erreurs transmises par next(err) et renvoie une réponse JSON.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Erreur de validation Mongoose (required, min, enum...) : données invalides.
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({ message: 'Données invalides', errors });
  }
  // Identifiant mal formé détecté par Mongoose.
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }
  // Doublon sur un champ unique (par exemple un email déjà utilisé).
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Cette valeur existe déjà' });
  }

  // Code fourni par l'erreur (JSON mal formé, corps trop gros...), sinon 500.
  const status = err.status || err.statusCode || 500;

  // Erreurs client (4xx) : le message peut être montré.
  if (status < 500) {
    return res.status(status).json({ message: err.message });
  }

  // Erreur serveur : on la journalise pour le développeur.
  console.error(err);
  // En production, message générique sans détail ni trace.
  const message = process.env.NODE_ENV === 'production' ? 'Erreur serveur' : err.message;
  res.status(500).json({ message });
};

// Exporte le gestionnaire d'erreurs.
module.exports = errorHandler;