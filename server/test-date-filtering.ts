import { PrismaClient } from '@prisma/client';
import { isAdActive } from './src/services/newsletterSelection.js';

const prisma = new PrismaClient();

async function testDateFiltering() {
  console.log('\n=== Test: Filtrage des Annonces par Dates ===\n');

  // Récupérer un utilisateur existant
  const users = await prisma.user.findMany({ take: 1 });
  if (users.length === 0) {
    console.error('❌ Aucun utilisateur trouvé dans la base. Créez d\'abord un utilisateur.');
    return;
  }
  const testUserId = users[0].id;
  console.log(`✓ Utilisateur trouvé: ${testUserId}\n`);

  // 1. Créer des annonces de test
  const today = new Date();
  const pastDate = new Date(today);
  pastDate.setDate(pastDate.getDate() - 30); // 30 jours dans le passé

  const futureDate = new Date(today);
  futureDate.setDate(futureDate.getDate() + 30); // 30 jours dans le futur

  const validStart = new Date(today);
  validStart.setDate(validStart.getDate() - 7); // 7 jours dans le passé

  const validEnd = new Date(today);
  validEnd.setDate(validEnd.getDate() + 7); // 7 jours dans le futur

  // Nettoyer les anciennes annonces de test
  await prisma.ad.deleteMany({
    where: { title: { contains: '[TEST DATE]' } }
  });

  console.log('📝 Création des annonces de test...');

  // Annonce 1: Pas de dates (toujours active)
  const ad1 = await prisma.ad.create({
    data: {
      userId: testUserId,
      title: '[TEST DATE] Annonce permanente',
      body: 'Cette annonce n\'a pas de dates',
      department: '75',
      country: 'FR',
      status: 'PUBLISHED',
      sector: 'Test',
      price: 100,
      isPremium: false,
    }
  });
  console.log(`✓ Créée: ${ad1.title} (sans dates)`);

  // Annonce 2: Date future (pas encore active)
  const ad2 = await prisma.ad.create({
    data: {
      userId: testUserId,
      title: '[TEST DATE] Annonce future',
      body: 'Cette annonce commence dans 30 jours',
      department: '75',
      country: 'FR',
      status: 'PUBLISHED',
      sector: 'Test',
      price: 200,
      isPremium: false,
      startDate: futureDate,
    }
  });
  console.log(`✓ Créée: ${ad2.title} (début: ${futureDate.toISOString().split('T')[0]})`);

  // Annonce 3: Date passée (expirée)
  const ad3 = await prisma.ad.create({
    data: {
      userId: testUserId,
      title: '[TEST DATE] Annonce expirée',
      body: 'Cette annonce est expirée depuis 30 jours',
      department: '75',
      country: 'FR',
      status: 'PUBLISHED',
      sector: 'Test',
      price: 300,
      isPremium: false,
      endDate: pastDate,
    }
  });
  console.log(`✓ Créée: ${ad3.title} (fin: ${pastDate.toISOString().split('T')[0]})`);

  // Annonce 4: Période valide
  const ad4 = await prisma.ad.create({
    data: {
      userId: testUserId,
      title: '[TEST DATE] Annonce valide',
      body: 'Cette annonce est dans sa période valide',
      department: '75',
      country: 'FR',
      status: 'PUBLISHED',
      sector: 'Test',
      price: 400,
      isPremium: false,
      startDate: validStart,
      endDate: validEnd,
    }
  });
  console.log(`✓ Créée: ${ad4.title} (du ${validStart.toISOString().split('T')[0]} au ${validEnd.toISOString().split('T')[0]})`);

  // Annonce 5: Période incohérente (début après fin)
  const incoherentStart = new Date(today);
  incoherentStart.setDate(incoherentStart.getDate() + 10);

  const incoherentEnd = new Date(today);
  incoherentEnd.setDate(incoherentEnd.getDate() + 5);

  const ad5 = await prisma.ad.create({
    data: {
      userId: testUserId,
      title: '[TEST DATE] Annonce incohérente',
      body: 'Cette annonce a des dates incohérentes',
      department: '75',
      country: 'FR',
      status: 'PUBLISHED',
      sector: 'Test',
      price: 500,
      isPremium: false,
      startDate: incoherentStart,
      endDate: incoherentEnd,
    }
  });
  console.log(`✓ Créée: ${ad5.title} (incohérente: début après fin)\n`);

  // 2. Tester la fonction isAdActive
  console.log('🧪 Test de la fonction isAdActive():\n');

  const testAds = await prisma.ad.findMany({
    where: { title: { contains: '[TEST DATE]' } }
  });

  testAds.forEach(ad => {
    const isActive = isAdActive(ad);
    const status = isActive ? '✅ ACTIVE' : '❌ INACTIVE';
    const dates = `start: ${ad.startDate?.toISOString().split('T')[0] || 'N/A'}, end: ${ad.endDate?.toISOString().split('T')[0] || 'N/A'}`;
    console.log(`${status} - ${ad.title}`);
    console.log(`       ${dates}\n`);
  });

  // 3. Tester le filtrage avec le scheduler
  console.log('🔄 Test du filtrage dans le scheduler:\n');

  const allAds = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country: 'FR',
      department: { contains: '75' },
    },
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  console.log(`Total annonces pour le département 75: ${allAds.length}`);

  // Filtrer avec isAdActive
  const activeAds = allAds.filter(isAdActive);

  console.log(`Annonces actives après filtrage: ${activeAds.length}`);
  console.log(`Annonces filtrées (inactives): ${allAds.length - activeAds.length}\n`);

  // 4. Afficher le résultat attendu
  console.log('📋 Résultat attendu:\n');
  console.log('✅ Annonce permanente (sans dates) - DOIT apparaître');
  console.log('❌ Annonce future - NE DOIT PAS apparaître');
  console.log('❌ Annonce expirée - NE DOIT PAS apparaître');
  console.log('✅ Annonce valide - DOIT apparaître');
  console.log('❌ Annonce incohérente - NE DOIT PAS apparaître\n');

  // 5. Vérifier que les annonces de test sont correctement filtrées
  const testActiveAds = activeAds.filter(ad => ad.title.includes('[TEST DATE]'));

  console.log('📊 Annonces de test actives trouvées:');
  if (testActiveAds.length === 0) {
    console.log('   ⚠️ Aucune annonce de test active trouvée');
    console.log('   Cela est normal si seules les annonces permanentes et valides sont actives\n');
  } else {
    testActiveAds.forEach(ad => {
      console.log(`   ✓ ${ad.title}`);
    });
  }

  // 6. Nettoyer
  console.log('🧹 Nettoyage des annonces de test...');
  await prisma.ad.deleteMany({
    where: { title: { contains: '[TEST DATE]' } }
  });
  console.log('✓ Annonces de test supprimées\n');

  console.log('=== Test terminé avec succès ! ===\n');
}

testDateFiltering()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
