// Importe Mongoose pour définir le schéma.
const mongoose = require('mongoose');
// Importe bcrypt pour hacher les mots de passe.
const bcrypt = require('bcrypt');

// Définit la structure d'un utilisateur.
const userSchema = new mongoose.Schema(
  {
    // Nom affiché de l'utilisateur.
    nom: { type: String, required: [true, 'Le nom est obligatoire'], trim: true },
    // Email unique, stocké en minuscules.
    email: {
      type: String,
      required: [true, "L'email est obligatoire"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Mot de passe haché, jamais renvoyé par défaut dans les requêtes.
    password: { type: String, required: [true, 'Le mot de passe est obligatoire'], minlength: 8, select: false },
    // Rôle de l'utilisateur : user par défaut.
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    // Produits favoris de l'utilisateur (relation N-N par références).
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  // Ajoute automatiquement createdAt et updatedAt.
  { timestamps: true }
);

// Hache le mot de passe avant chaque enregistrement s'il a changé.
userSchema.pre('save', async function () {
  // Ne rehache pas un mot de passe déjà haché.
  if (!this.isModified('password')) return;
  // 12 tours : environ 4 fois plus lent à casser que 10, tout en restant rapide pour une connexion.
  this.password = await bcrypt.hash(this.password, Number(process.env.BCRYPT_ROUNDS) || 12);
});

// Crée et exporte le modèle User.
module.exports = mongoose.model('User', userSchema);