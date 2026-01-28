import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testPopulateJobs() {
  console.log('\n=== Test: Peupler les Jobs avec les Annonces ===\n');

  // 1. Récupérer les jobs PENDING
  const pendingJobs = await prisma.newsletterJob.findMany({
    where: { status: 'PENDING' },
    take: 1
  });

  if (pendingJobs.length === 0) {
    console.log('Aucun job PENDING trouvé');
    return;
  }

  const job = pendingJobs[0];
  console.log(`Job testé: ${job.id.substring(0, 8)}... (${job.country}/${job.departmentCode})`);

  // 2. Récupérer les annonces disponibles
  const ads = await prisma.ad.findMany({
    where: {
      status: 'PUBLISHED',
      country: job.country,
      OR: [
        { department: 'All' },
        { department: job.departmentCode },
        { department: { contains: job.departmentCode } }
      ]
    },
    take: 10,
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' }
    ]
  });

  console.log(`\n${ads.length} annonces trouvées pour ce département`);
  console.log('Annonces:', ads.map(a => ({ id: a.id.substring(0, 8), title: a.title, dept: a.department, premium: a.isPremium })));

  // 3. Ajouter les annonces au job
  const items = [];
  for (const ad of ads) {
    const item = await prisma.newsletterItem.create({
      data: {
        jobId: job.id,
        adId: ad.id,
        type: 'CLIENT',
        position: items.length
      }
    });
    items.push(item);
  }

  console.log(`\n✓ ${items.length} items ajoutés au job`);

  // 4. Afficher le résultat
  const updatedJob = await prisma.newsletterJob.findUnique({
    where: { id: job.id },
    include: { items: { include: { ad: true } } }
  });

  console.log('\n=== Job mis à jour ===');
  console.log(`ID: ${updatedJob!.id}`);
  console.log(`Département: ${updatedJob!.country}/${updatedJob!.departmentCode}`);
  console.log(`Statut: ${updatedJob!.status}`);
  console.log(`Items: ${updatedJob!.items.length}`);

  console.log('\n=== Liste des items ===');
  updatedJob!.items.forEach((item, i) => {
    console.log(`${i + 1}. [${item.ad.isPremium ? 'PREMIUM' : 'STANDARD'}] ${item.ad.title}`);
  });

  console.log('\n=== Test terminé ===\n');
}

testPopulateJobs()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
