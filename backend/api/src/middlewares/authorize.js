// Crée un middleware qui n'autorise que les rôles indiqués.
const authorize = (...roles) => (req, res, next) => {
  // Sécurité : auth doit avoir été exécuté avant.
  if (!req.user) {
    return res.status(401).json({ message: 'Authentification requise' });
  }
  // Connecté mais rôle non autorisé.
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Accès refusé : rôle insuffisant' });
  }
  // Rôle accepté : on continue.
  next();
};

// Exporte la fabrique de middleware.
module.exports = authorize;
