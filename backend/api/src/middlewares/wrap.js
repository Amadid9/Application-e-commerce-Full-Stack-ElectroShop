// Enveloppe un contrôleur async et transmet ses erreurs à next().
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Exporte le wrapper pour les routes.
module.exports = wrap;