import { PrismaClient } from '@prisma/client';
import * as fs from 'fs/promises';

const prisma = new PrismaClient();

async function simulateCron() {
  console.log('\n=== Simulation du CRON Automatique ===\n');
  console.log('Heure actuelle:', new Date().toISOString());
  console.log('Fréquence: Toutes les heures\n');

  // 1. Récupérer les configurations actives
  const configs = await prisma.newsletterConfig.findMany({
    where: { active: true }
  });

  console.log(`📋 Configurations actives: ${configs.length}`);
  configs.forEach(c => {
    console.log(`   • ${c.country}: ${c.frequency} à ${c.time}`);
  });

  // 2. Pour chaque configuration
  for (const config of configs) {
    console.log(`\n🔄 Traitement de la config ${config.id}...`);

    // Trouver les départements avec des abonnés
    const departments = await prisma.subscriber.groupBy({
      by: ['department'],
      where: {
        status: 'ACTIVE',
        country: config.country
      }
    });

    console.log(`   ${departments.length} départements avec des abonnés`);

    // Pour chaque département
    let jobsCreated = 0;
    let jobsProcessed = 0;

    for (const dept of departments) {
      const deptCode = dept.department;

      // Vérifier si un job existe déjà pour aujourd'hui
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todayEnd = new Date(today);
      todayEnd.setHours(23, 59, 59, 999);

      let job = await prisma.newsletterJob.findFirst({
        where: {
          configId: config.id,
          country: config.country,
          departmentCode: deptCode,
          scheduledAt: {
            gte: today,
            lte: todayEnd
          }
        },
        include: {
          items: { include: { ad: true } }
        }
      });

      // Si pas de job, en créer un
      if (!job) {
        const scheduledAt = new Date();
        const [hours, minutes] = config.time.split(':');
        scheduledAt.setHours(parseInt(hours), parseInt(minutes), 0, 0);

        job = await prisma.newsletterJob.create({
          data: {
            configId: config.id,
            country: config.country,
            departmentCode: deptCode,
            scheduledAt,
            status: 'PENDING'
          },
          include: {
            items: { include: { ad: true } }
          }
        });
        jobsCreated++;
        console.log(`   ✓ Job créé pour ${deptCode}: ${job.id.substring(0, 8)}...`);
      }

      // Si le job n'a pas d'items, les ajouter
      if (job.items.length === 0) {
        const ads = await prisma.ad.findMany({
          where: {
            status: 'PUBLISHED',
            country: config.country,
            OR: [
              { department: 'All' },
              { department: deptCode },
              { department: { contains: deptCode } }
            ]
          },
          take: 10,
          orderBy: [
            { isPremium: 'desc' },
            { createdAt: 'desc' }
          ]
        });

        if (ads.length > 0) {
          for (const ad of ads) {
            await prisma.newsletterItem.create({
              data: {
                jobId: job.id,
                adId: ad.id,
                type: 'CLIENT',
                position: 0
              }
            });
          }
          console.log(`     • ${ads.length} annonces ajoutées`);
        }

        // Recharger le job avec les items
        job = await prisma.newsletterJob.findUnique({
          where: { id: job.id },
          include: { items: { include: { ad: true } } }
        });
      }

      // Si le job est PENDING et a des items, générer le HTML
      if (job && job.status === 'PENDING' && job.items.length > 0) {
        const html = generateHTML(job, job.items);

        await prisma.newsletterJob.update({
          where: { id: job.id },
          data: {
            generatedHtml: html,
            htmlGeneratedAt: new Date(),
            status: 'READY_TO_SEND'
          }
        });

        // Sauvegarder le HTML dans un fichier
        const filename = `/tmp/newsletter-${config.country}-${deptCode}-${Date.now()}.html`;
        await fs.writeFile(filename, html);

        console.log(`     • HTML généré (${html.length} car.) → ${filename}`);
        jobsProcessed++;
      }
    }

    console.log(`   → Jobs créés: ${jobsCreated}, Processés: ${jobsProcessed}`);
  }

  // 3. Résumé final
  console.log('\n📊 Résumé de la simulation:');
  const stats = await prisma.newsletterJob.groupBy({
    by: ['status'],
    _count: { status: true }
  });

  console.log('\nStatut des jobs:');
  stats.forEach(s => {
    console.log(`   ${s.status}: ${s._count.status}`);
  });

  console.log('\n✅ Simulation terminée avec succès !\n');
}

function generateHTML(job: any, items: any[]) {
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  let itemsHTML = items.map((item) => {
    const ad = item.ad;
    return `
      <div style="background: ${ad.isPremium ? '#fff9e6' : '#ffffff'}; border: 1px solid ${ad.isPremium ? '#ffd700' : '#e0e0e0'}; border-radius: 8px; padding: 20px; margin-bottom: 15px;">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
          <h3 style="margin: 0; color: #333; font-size: 18px;">${ad.title}</h3>
          ${ad.isPremium ? '<span style="background: #ffd700; color: #333; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold;">PREMIUM</span>' : ''}
        </div>
        <p style="margin: 0 0 10px 0; color: #666; font-size: 14px; line-height: 1.5;">${ad.body}</p>
        ${ad.department ? `<p style="margin: 0; font-size: 12px; color: #999;">📍 ${ad.department === 'All' ? 'France entière' : ad.department}</p>` : ''}
        ${ad.price ? `<p style="margin: 5px 0 0 0; font-size: 16px; font-weight: bold; color: #2ecc71;">${ad.price}€</p>` : ''}
      </div>
    `;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Newsletter - ${job.departmentCode}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px;">
    <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #3498db;">
      <h1 style="margin: 0; color: #3498db; font-size: 28px;">Business Newsletter</h1>
      <p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">Votre quotidien économique</p>
      <p style="margin: 5px 0 0 0; color: #999; font-size: 12px;">${today} • Département ${job.departmentCode}</p>
    </div>

    <div style="margin-bottom: 30px;">
      <h2 style="color: #333; font-size: 20px; margin-bottom: 15px;">📰 Les Offres du Jour</h2>
      ${itemsHTML}
    </div>

    <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e0e0e0; color: #999; font-size: 12px;">
      <p style="margin: 0;">Vous recevez cet email car vous êtes abonné à Business Newsletter.</p>
      <p style="margin: 5px 0 0 0;"><a href="{{unsubscribeUrl}}" style="color: #3498db;">Se désabonner</a></p>
    </div>
  </div>
</body>
</html>`;
}

simulateCron()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
