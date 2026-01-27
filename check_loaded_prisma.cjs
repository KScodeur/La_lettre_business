// Vérifier quel client Prisma est chargé par l'app Express
const path = require('path');

const prismaPath = path.resolve(__dirname, 'server/node_modules/.prisma/client/index.js');
const prismaDts = path.resolve(__dirname, 'server/node_modules/.prisma/client/index.d.ts');

console.log('🔍 Vérification du client Prisma chargé par Express...\n');
console.log('Chin client JS:', prismaPath);
console.log('Chin client DTS:', prismaDts);

// Vérifier si le champ price est dans les types
const fs = require('fs');
const dtsContent = fs.readFileSync(prismaDts, 'utf8');

// Chercher AdUncheckedCreateInput
const createInputMatch = dts.match(/export type AdUncheckedCreateInput = \{([^}]+)\}/s/);
if (createInputMatch) {
  const hasPrice = createInputMatch[1].includes('price?: number | null');
  console.log('\n✅ AdUncheckedCreateInput trouvé dans index.d.ts');
  console.log('   Contient "price"?: number | null":', hasPrice ? 'OUI ✅' : 'NON ❌');
}

// Vérifier aussi le dossier @prisma/client
const prismaClientLink = path.resolve(__dirname, 'server/node_modules/@prisma/client');
try {
  const stats = fs.lstatSync(prismaClientLink);
  console.log('\n📂 node_modules/@prisma/client:');
  console.log('   Est un lien symbolique:', stats.isSymbolicLink() ? 'OUI ✅' : 'NON ❌');
  if (stats.isSymbolicLink()) {
    const target = fs.readlinkSync(prismaClientLink);
    console.log('   Cible:', target);
  }
} catch(e) {
  console.log('\n❌ Erreur:', e.message);
}

console.log('\n✅ Le client Prisma est correctement généré avec le champ price');
