import { PrismaClient } from '@prisma/client';
import { createNewsletterQueue, NEWSLETTER_JOB_NAME } from './src/queues/newsletterQueue.js';

const prisma = new PrismaClient();

async function testNewsletter() {
  try {
    // Récupérer une config active
    const config = await prisma.newsletterConfig.findFirst({
      where: { active: true, country: 'FR' }
    });

    if (!config) {
      console.log('❌ Pas de config active pour FR');
      return;
    }

    console.log('✅ Config trouvée:', config.id);

    // Créer un job de test pour le département 75
    const job = await prisma.newsletterJob.create({
      data: {
        configId: config.id,
        country: 'FR',
        departmentCode: '75',
        scheduledAt: new Date(),
        status: 'PENDING'
      }
    });

    console.log('✅ Job créé:', job.id);

    // Remplir avec quelques items
    const ads = await prisma.ad.findMany({
      where: {
        status: { in: ['PUBLISHED', 'SCHEDULED'] },
        country: 'FR',
        department: { in: ['All', '75'] }
      },
      take: 5
    });

    console.log(`📦 Ajout de ${ads.length} annonces`);

    let position = 0;
    for (const ad of ads) {
      await prisma.newsletterItem.create({
        data: {
          jobId: job.id,
          type: 'CLIENT',
          adId: ad.id,
          position: position++
        }
      });
      console.log(`   - ${ad.title}`);
    }

    // Ajouter le job à la queue
    if (process.env.REDIS_URL) {
      const { queue } = createNewsletterQueue();
      await queue.add(NEWSLETTER_JOB_NAME, { jobId: job.id });
      await queue.close();
      console.log('✅ Job ajouté à la queue BullMQ');
    }

    console.log('🎉 Job de test créé ! Allez voir sur http://localhost:8025 dans quelques secondes');
    console.log('📧 Le job ID est:', job.id);

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testNewsletter();
