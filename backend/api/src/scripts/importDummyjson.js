// Importe des produits depuis https://dummyjson.com avec leurs vraies images.
// Usage (depuis backend/api) : node src/scripts/importDummyjson.js
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

const API = 'https://dummyjson.com/products';
const TAUX = 10; // conversion approximative dollars -> DH

// Pour chaque catégorie du site : où chercher et comment filtrer les titres.
const sources = [
  { categorie: 'PC', url: `${API}/category/laptops?limit=0`, filtre: /./ },
  { categorie: 'Téléphones', url: `${API}/category/smartphones?limit=0`, filtre: /./ },
  { categorie: 'Claviers', url: `${API}/search?q=keyboard&limit=0`, filtre: /keyboard|clavier/i },
  { categorie: 'Souris', url: `${API}/search?q=mouse&limit=0`, filtre: /mouse|souris/i },
  { categorie: 'Écrans', url: `${API}/search?q=monitor&limit=0`, filtre: /monitor|écran|ecran|screen/i },
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  for (const { categorie, url, filtre } of sources) {
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`${categorie} : erreur ${res.status}, catégorie ignorée`);
      continue;
    }
    const data = await res.json();
    const produits = data.products.filter((p) => filtre.test(p.title));

    if (produits.length === 0) {
      console.log(`${categorie} : aucun produit trouvé dans l'API, catégorie inchangée`);
      continue;
    }

    // Remplace les anciens produits de cette catégorie.
    await Product.deleteMany({ category: categorie });
    await Product.insertMany(
      produits.map((p) => ({
        title: p.title,
        description: p.description,
        category: categorie,
        price: Math.round(p.price * TAUX),
        stock: p.stock ?? 10,
        rating: Math.min(5, Math.max(0, Math.round(p.rating * 10) / 10)),
        ratingCount: p.reviews ? p.reviews.length : 0,
        thumbnail: p.thumbnail,
      }))
    );
    console.log(`${categorie} : ${produits.length} produit(s) importé(s)`);
  }
}

main()
  .catch((err) => {
    console.error('Erreur :', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());