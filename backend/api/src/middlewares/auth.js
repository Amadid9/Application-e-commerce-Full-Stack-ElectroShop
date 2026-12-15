// Importe jsonwebtoken pour vérifier les jetons.
const jwt = require('jsonwebtoken');

// Vérifie le jeton Bearer et ajoute son contenu dans req.user.
const auth = (req, res, next) => {
  // Lit l'en-tête "Authorization: Bearer <token>".
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  // Jeton absent ou mal formé.
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Jeton manquant' });
  }

  try {
    // Vérifie la signature et l'expiration du jeton.
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch (err) {
    // Jeton expiré ou falsifié.
    const message = err.name === 'TokenExpiredError' ? 'Jeton expiré' : 'Jeton invalide';
    return res.status(401).json({ message });
  }
};

// Exporte le middleware.
module.exports = auth;