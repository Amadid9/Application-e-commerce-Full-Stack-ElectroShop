// Ajoute des produits informatiques sans supprimer les produits existants.
// Usage (depuis backend/api) : node src/scripts/addProducts.js
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

// [titre, catégorie, prix, stock, description]
const liste = [
  ['PC portable Lenovo IdeaPad 3', 'PC', 5500, 12, 'Ryzen 5, 8 Go de RAM, SSD 512 Go, 15,6 pouces'],
  ['PC portable HP Pavilion 15', 'PC', 7200, 8, 'Core i5, 16 Go de RAM, SSD 512 Go'],
  ['PC portable Dell Latitude 5440', 'PC', 9500, 5, 'Core i7, 16 Go de RAM, SSD 512 Go'],
  ['Samsung Galaxy A55', 'Téléphones', 3900, 20, 'Écran 6,6 pouces, 128 Go'],
  ['iPhone 15', 'Téléphones', 8500, 7, 'Écran 6,1 pouces, 128 Go'],
  ['Xiaomi Redmi Note 13', 'Téléphones', 2200, 25, 'Écran 6,67 pouces, 128 Go'],
  ['Clavier Logitech K120', 'Claviers', 120, 40, 'Clavier filaire USB'],
  ['Clavier mécanique Redragon Kumara K552', 'Claviers', 400, 15, 'Clavier mécanique compact rétroéclairé'],
  ['Clavier sans fil Logitech MX Keys', 'Claviers', 1200, 10, 'Clavier Bluetooth rétroéclairé'],
  ['Souris Logitech M185', 'Souris', 130, 50, 'Souris sans fil compacte'],
  ['Souris gaming Logitech G102', 'Souris', 250, 30, 'Souris filaire, capteur optique'],
  ['Souris Logitech MX Master 3S', 'Souris', 1100, 9, 'Souris ergonomique sans fil'],
  ['Écran Dell 24 pouces P2422H', 'Écrans', 1900, 11, 'Full HD, dalle IPS'],
  ['Écran Samsung Odyssey G3 24 pouces', 'Écrans', 1700, 14, 'Full HD, écran gaming'],
  ['Écran LG 27 pouces UltraGear', 'Écrans', 2800, 6, 'Écran gaming 27 pouces'],
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  let ajoutes = 0;

  for (const [title, category, price, stock, description] of liste) {
    // Évite les doublons si le script est relancé.
    if (await Product.exists({ title })) continue;
    await Product.create({ title, category, price, stock, description });
    ajoutes++;
  }

  console.log(`${ajoutes} produit(s) ajouté(s)`);
}

main()
  .catch((err) => {
    console.error('Erreur :', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
