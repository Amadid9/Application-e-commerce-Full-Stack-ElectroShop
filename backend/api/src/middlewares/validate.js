// Importe les outils de validation d'express-validator.
const { body, validationResult } = require('express-validator');

// Format d'un identifiant MongoDB (24 caractères hexadécimaux).
const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// Crée un middleware qui vérifie le paramètre d'URL indiqué.
const validateParamId = (name) => (req, res, next) => {
  if (!OBJECT_ID.test(req.params[name])) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }
  next();
};

// Vérifie :id (Partie 2) et :productId (favoris).
const validateObjectId = validateParamId('id');
const validateProductId = validateParamId('productId');

// Renvoie 400 avec la liste des erreurs si une règle a échoué.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Données invalides',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// Règles pour la création d'un produit.
const productCreateRules = [
  body('title').isString().trim().notEmpty().withMessage('Le titre est obligatoire'),
  body('category').isString().trim().notEmpty().withMessage('La catégorie est obligatoire'),
  body('price').isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif').toFloat(),
  body('stock').optional().isInt({ min: 0 }).withMessage('Le stock doit être un entier positif').toInt(),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('La note doit être entre 0 et 5').toFloat(),
  body('description').optional().isString().withMessage('La description doit être un texte'),
  body('thumbnail').optional({ values: 'falsy' }).isURL().withMessage("L'image doit être une URL"),
];

// Règles pour la modification d'un produit : tous les champs sont facultatifs.
const productUpdateRules = [
  body('title').optional().isString().trim().notEmpty().withMessage('Le titre ne peut pas être vide'),
  body('category').optional().isString().trim().notEmpty().withMessage('La catégorie ne peut pas être vide'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif').toFloat(),
  body('stock').optional().isInt({ min: 0 }).withMessage('Le stock doit être un entier positif').toInt(),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('La note doit être entre 0 et 5').toFloat(),
  body('description').optional().isString().withMessage('La description doit être un texte'),
  body('thumbnail').optional({ values: 'falsy' }).isURL().withMessage("L'image doit être une URL"),
];

// Règles pour l'inscription (isString : refuse les objets comme { "$ne": null }).
const registerRules = [
  body('nom').isString().trim().notEmpty().withMessage('Le nom est obligatoire'),
  body('email').isString().trim().isEmail().withMessage('Email invalide').toLowerCase(),
  body('password').isString().isLength({ min: 8 }).withMessage('Le mot de passe doit contenir au moins 8 caractères'),
];

// Règles pour la connexion.
const loginRules = [
  body('email').isString().trim().isEmail().withMessage('Email invalide').toLowerCase(),
  body('password').isString().notEmpty().withMessage('Le mot de passe est obligatoire'),
];

// Règles pour la création d'une commande.
const orderRules = [
  body('items').isArray({ min: 1 }).withMessage('La commande doit contenir au moins un produit'),
  body('items.*.productId').isString().matches(OBJECT_ID).withMessage('Identifiant de produit invalide'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('La quantité doit être un entier ≥ 1').toInt(),
];

// Règles pour un avis : note entière de 1 à 5, commentaire de 500 caractères maximum.
const reviewRules = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('La note doit être un entier entre 1 et 5').toInt(),
  body('comment').optional().isString().trim().isLength({ max: 500 }).withMessage('Le commentaire dépasse 500 caractères'),
];

// Exporte les middlewares et les règles.
module.exports = {
  validateObjectId,
  validateProductId,
  validate,
  productCreateRules,
  productUpdateRules,
  registerRules,
  loginRules,
  orderRules,
  reviewRules,
};