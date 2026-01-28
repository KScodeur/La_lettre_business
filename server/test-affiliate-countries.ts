import { PrismaClient } from '@prisma/client';
import { selectAffiliateOffers } from './src/services/newsletterSelection.js';

const prisma = new PrismaClient();

async function testAffiliates() {
  console.log('\n=== Test: Sélection des Offres d\'Affiliation ===\n');

  // Test France (FR)
  console.log('🇫🇷 Test pour France (FR) - Département 33:');
  const frOffers = await selectAffiliateOffers('FR', '33', 10, false);
  console.log(`   ${frOffers.length} offres trouvées`);
  frOffers.forEach(o => console.log(`   - ${o.title}`));

  // Test Belgique (BE)
  console.log('\n🇧🇪 Test pour Belgique (BE) - Province BRU:');
  const beOffers = await selectAffiliateOffers('BE', 'BRU', 10, false);
  console.log(`   ${beOffers.length} offres trouvées`);
  beOffers.forEach(o => console.log(`   - ${o.title}`));

  // Test Suisse (CH)
  console.log('\n🇨🇭 Test pour Suisse (CH) - Canton GE:');
  const chOffers = await selectAffiliateOffers('CH', 'GE', 10, false);
  console.log(`   ${chOffers.length} offres trouvées`);
  chOffers.forEach(o => console.log(`   - ${o.title}`));

  // Résumé
  console.log('\n📊 Résumé:');
  console.log(`   • France: ${frOffers.length} offres`);
  console.log(`   • Belgique: ${beOffers.length} offres`);
  console.log(`   • Suisse: ${chOffers.length} offres`);

  prisma.$disconnect();
}

testAffiliates();
