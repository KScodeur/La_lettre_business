import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkSubscriberCountries() {
  console.log('\n=== Vérification des Abonnés ===\n');

  const subscribers = await prisma.subscriber.groupBy({
    by: ['country'],
    _count: true,
    where: { status: 'ACTIVE' }
  });

  console.table(subscribers);

  // Corriger si nécessaire
  const franceSubs = await prisma.subscriber.count({
    where: { country: 'France' }
  });

  if (franceSubs > 0) {
    console.log(`\n⚠️ ${franceSubs} abonnés avec country='France' trouvés`);
    console.log('🔧 Correction en cours...');

    await prisma.subscriber.updateMany({
      where: { country: 'France' },
      data: { country: 'FR' }
    });

    console.log('✓ Correction effectuée');
  } else {
    console.log('\n✅ Tous les abonnés ont des codes pays corrects');
  }

  prisma.$disconnect();
}

checkSubscriberCountries();
