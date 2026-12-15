// Répond 404 pour toute route qui n'a été gérée par aucun routeur.
const notFound = (req, res) => {
  res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
};

// Exporte le middleware.
module.exports = notFound;