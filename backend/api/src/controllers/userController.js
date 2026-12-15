// Importe le modèle User.
const User = require('../models/User');

// GET /api/v1/users : liste des utilisateurs (admin uniquement).
exports.getUsers = async (req, res) => {
  // Le mot de passe est exclu automatiquement (select: false).
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
};