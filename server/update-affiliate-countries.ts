import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updateAffiliateCountries() {
  console.log('\n=== Mise à jour des Pays des Offres d\'Affiliation ===\n');

  // Configuration des pays disponibles
  const availableCountries = {
    'FR': 'France',
    'BE': 'Belgique',
    'CH': 'Suisse',
    'LU': 'Luxembourg',
    'MC': 'Monaco',
  };

  // Stratégie de mise à jour
  const updateStrategy = {
    // Offres premium (priorité élevée) → Tous les pays
    highPriority: ['FR', 'BE', 'CH', 'LU', 'MC'],

    // Offres standard → Pays principaux
    standardPriority: ['FR', 'BE', 'CH'],

    // Offres spécifiques → France + Belgique uniquement
    specificPriority: ['FR', 'BE'],
  };

  // Récupérer toutes les offres actives
  const activeOffers = await prisma.affiliateOffer.findMany({
    where: { active: true }
  });

  console.log(`📊 ${activeOffers.length} offres actives trouvées\n`);

  // Afficher la configuration proposée
  console.log('🌍 Configuration proposée:\n');
  console.log('┌─────────────────────────────────┬──────────────────────────────┐');
  console.log('│ Type d\'offre                  │ Pays proposés                 │');
  console.log('├─────────────────────────────────┼──────────────────────────────┤');
  console.log('│ Haute priorité (1-3)            │ FR, BE, CH, LU, MC          │');
  console.log('│ Priorité standard (4-7)        │ FR, BE, CH                  │');
  console.log('│ Priorité basse (8-10)          │ FR, BE                      │');
  console.log('└─────────────────────────────────┴──────────────────────────────┘\n');

  // Mettre à jour chaque offre
  let updatedCount = 0;

  for (const offer of activeOffers) {
    let newCountries: string[];

    // Déterminer les pays selon la priorité
    if (offer.priority <= 3) {
      newCountries = updateStrategy.highPriority;
    } else if (offer.priority <= 7) {
      newCountries = updateStrategy.standardPriority;
    } else {
      newCountries = updateStrategy.specificPriority;
    }

    // Mettre à jour l'offre
    await prisma.affiliateOffer.update({
      where: { id: offer.id },
      data: { countries: newCountries }
    });

    const countriesStr = newCountries.join(', ');
    console.log(`✓ ${offer.title.substring(0, 40).padEnd(40)} [Priority: ${offer.priority}] → [${countriesStr}]`);

    updatedCount++;
  }

  // Vérifier le résultat
  console.log('\n✅ Résultat après mise à jour:\n');

  const finalOffers = await prisma.affiliateOffer.findMany({
    where: { active: true },
    orderBy: { priority: 'asc' }
  });

  const summary = finalOffers.reduce((acc, offer) => {
    const key = offer.countries.join(',');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  console.table(Object.entries(summary).map(([countries, count]) => ({
    Pays: countries,
    Nombre: String(count)
  })));

  console.log(`\n📊 Résumé:`);
  console.log(`   • ${updatedCount} offres mises à jour`);
  console.log(`   • ${activeOffers.length - updatedCount} offres inchangées`);
  console.log(`   • ${Object.keys(summary).length} configurations de pays différentes\n`);

  console.log('=== Mise à jour terminée ===\n');
}

updateAffiliateCountries()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
