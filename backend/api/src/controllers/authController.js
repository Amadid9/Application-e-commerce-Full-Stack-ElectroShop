// Importe bcrypt pour comparer les mots de passe.
const bcrypt = require('bcrypt');
// Importe jsonwebtoken pour créer les jetons.
const jwt = require('jsonwebtoken');
// Importe le modèle User.
const User = require('../models/User');

// Crée un jeton JWT contenant l'identifiant et le rôle.
const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES,
  });

// Garde uniquement les informations publiques de l'utilisateur.
const publicUser = (user) => ({ id: user._id, nom: user.nom, email: user.email, role: user.role });

// POST /api/v1/auth/register : création d'un compte.
exports.register = async (req, res) => {
  const { nom, email, password } = req.body;

  // Refuse un email déjà utilisé.
  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ message: 'Cet email est déjà utilisé' });

  // Crée l'utilisateur ; le rôle "user" est imposé par défaut par le schéma.
  const user = await User.create({ nom, email, password });

  // Renvoie un jeton pour connecter directement le nouvel utilisateur.
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
};

// POST /api/v1/auth/login : connexion.
exports.login = async (req, res) => {
  const { email, password } = req.body;

  // Récupère l'utilisateur avec son mot de passe (masqué par défaut).
  const user = await User.findOne({ email }).select('+password');

  // Compare le mot de passe saisi avec le hash enregistré.
  const ok = user && (await bcrypt.compare(password, user.password));

  // Même message pour un email inconnu ou un mauvais mot de passe.
  if (!ok) return res.status(401).json({ message: 'Email ou mot de passe incorrect' });

  res.json({ token: signToken(user), user: publicUser(user) });
};

// GET /api/v1/auth/me : profil de l'utilisateur connecté.
exports.me = async (req, res) => {
  // req.user a été ajouté par le middleware auth.
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: 'Utilisateur introuvable' });
  res.json({ user: publicUser(user) });
};
