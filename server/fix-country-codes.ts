import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixCountryCodes() {
  console.log('\n=== Standardisation des Codes Pays ===\n');

  // 1. Vérifier l'état actuel
  console.log('📊 État actuel des annonces:');
  const ads = await prisma.ad.findMany({
    where: { status: 'PUBLISHED' },
    select: {
      country: true,
      _count: true
    }
  });

  // Grouper par pays
  const byCountry = ads.reduce((acc, ad) => {
    acc[ad.country] = (acc[ad.country] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  console.table(Object.entries(byCountry).map(([country, count]) => ({ country, count })));

  // 2. Corriger les annonces avec 'France' → 'FR'
  console.log('\n🔧 Correction des annonces...');
  const franceAds = await prisma.ad.findMany({
    where: { country: 'France' },
    select: { id: true, title: true, country: true }
  });

  if (franceAds.length > 0) {
    console.log(`   ${franceAds.length} annonces trouvées avec country='France'`);

    await prisma.ad.updateMany({
      where: { country: 'France' },
      data: { country: 'FR' }
    });

    console.log('   ✓ mises à jour vers country=FR');
  } else {
    console.log('   ✗ Aucune annonce avec country=France');
  }

  // 3. Vérifier les autres pays
  const otherCountries = await prisma.ad.findMany({
    where: {
      country: { notIn: ['FR', 'BE', 'CH', 'All'] }
    },
    select: {
      country: true,
      id: true,
      title: true
    }
  });

  if (otherCountries.length > 0) {
    console.log('\n⚠️ Autres pays trouvés (à vérifier):');
    otherCountries.forEach(ad => {
      console.log(`   - ${ad.country}: ${ad.title.substring(0, 50)}...`);
    });
  }

  // 4. Vérifier le résultat
  console.log('\n✅ Résultat après correction:');
  const finalAds = await prisma.ad.findMany({
    where: { status: 'PUBLISHED' },
    select: {
      country: true,
      _count: true
    }
  });

  const finalByCountry = finalAds.reduce((acc, ad) => {
    acc[ad.country] = (acc[ad.country] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  console.table(Object.entries(finalByCountry).map(([country, count]) => ({ country, count })));

  console.log('\n=== Correction terminée ===\n');
}

fixCountryCodes()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
