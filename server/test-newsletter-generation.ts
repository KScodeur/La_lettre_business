import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testNewsletterGeneration() {
  console.log('\n=== Test de Génération Automatique de Newsletter ===\n');

  // 1. Récupérer la configuration FR daily
  const config = await prisma.newsletterConfig.findUnique({
    where: { id: 'test-config-fr-daily' }
  });

  if (!config) {
    console.error('Configuration FR non trouvée');
    return;
  }

  console.log('Configuration trouvée:', {
    country: config.country,
    frequency: config.frequency,
    time: config.time,
    timezone: config.timezone
  });

  // 2. Trouver les départements avec des abonnés
  const departments = await prisma.subscriber.groupBy({
    by: ['department'],
    where: {
      status: 'ACTIVE',
      country: 'FR'
    },
    _count: { department: true }
  });

  console.log(`\n${departments.length} départements avec des abonnés actifs`);

  // 3. Pour chaque département, créer un job
  const createdJobs = [];

  for (const dept of departments) {
    const deptCode = dept.department;

    // Vérifier si un job existe déjà pour aujourd'hui
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingJob = await prisma.newsletterJob.findFirst({
      where: {
        configId: config.id,
        country: config.country,
        departmentCode: deptCode,
        scheduledAt: {
          gte: today
        }
      }
    });

    if (existingJob) {
      console.log(`✓ Job existe déjà pour ${deptCode}: ${existingJob.id} (${existingJob.status})`);
      continue;
    }

    // Créer un nouveau job
    const scheduledAt = new Date();
    scheduledAt.setHours(9, 0, 0, 0); // 09:00

    const job = await prisma.newsletterJob.create({
      data: {
        configId: config.id,
        country: config.country,
        departmentCode: deptCode,
        scheduledAt,
        status: 'PENDING'
      }
    });

    console.log(`✓ Job créé pour ${deptCode}: ${job.id}`);
    createdJobs.push(job);
  }

  console.log(`\n${createdJobs.length} nouveaux jobs créés`);

  // 4. Afficher le résumé
  console.log('\n=== Résumé ===');
  console.log(`Jobs créés: ${createdJobs.length}`);
  console.log(`Départements concernés: ${departments.length}`);

  if (createdJobs.length > 0) {
    console.log('\nPremier job créé (détails):');
    const firstJob = await prisma.newsletterJob.findUnique({
      where: { id: createdJobs[0].id },
      include: {
        items: true
      }
    });

    if (firstJob) {
      console.log({
        id: firstJob.id,
        country: firstJob.country,
        department: firstJob.departmentCode,
        scheduledAt: firstJob.scheduledAt,
        status: firstJob.status,
        itemsCount: firstJob.items.length
      });
    }
  }

  console.log('\n=== Test terminé ===\n');
}

testNewsletterGeneration()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
