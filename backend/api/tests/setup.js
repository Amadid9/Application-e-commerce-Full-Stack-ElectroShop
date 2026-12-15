// Charge les variables de .env sans afficher de message.
require('dotenv').config({ quiet: true });

// Indique à l'application qu'elle tourne en mode test (désactive le rate limit).
process.env.NODE_ENV = 'test';

// Refuse de lancer les tests sans base dédiée.
if (!process.env.MONGO_URI_TEST) {
  throw new Error('MONGO_URI_TEST manquant dans .env');
}

// Remplace la base normale par la base de test.
process.env.MONGO_URI = process.env.MONGO_URI_TEST;