// Vrai si une clé commence par $ ou contient un point, à n'importe quelle profondeur.
const hasForbiddenKey = (value) => {
  if (Array.isArray(value)) return value.some(hasForbiddenKey);
  if (value !== null && typeof value === 'object') {
    return Object.keys(value).some(
      (key) => key.startsWith('$') || key.includes('.') || hasForbiddenKey(value[key])
    );
  }
  return false;
};

// Rejette toute requête contenant un opérateur MongoDB dans le corps, la query ou les paramètres.
const sanitize = (req, res, next) => {
  if (hasForbiddenKey(req.body) || hasForbiddenKey(req.query) || hasForbiddenKey(req.params)) {
    return res.status(400).json({ message: 'Opérateur MongoDB interdit dans la requête' });
  }
  next();
};

module.exports = sanitize;