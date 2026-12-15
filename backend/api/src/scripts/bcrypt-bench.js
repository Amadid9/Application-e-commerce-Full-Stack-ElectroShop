// Mesure le temps d'un hachage bcrypt selon le nombre de tours.
const bcrypt = require('bcrypt');

async function bench() {
  for (const rounds of [10, 12, 14]) {
    console.time(`bcrypt ${rounds} tours`);
    await bcrypt.hash('motdepasse1', rounds);
    console.timeEnd(`bcrypt ${rounds} tours`);
  }
}

bench();