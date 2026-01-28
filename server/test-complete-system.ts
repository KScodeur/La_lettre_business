import { PrismaClient } from '@prisma/client';
import * as fs from 'fs/promises';

const prisma = new PrismaClient();

async function testCompleteSystem() {
  console.log('\n=== Test du Système Complet de Génération Automatique ===\n');

  // 1. Vérifier l'état actuel
  console.log('📊 État actuel:');
  const allJobs = await prisma.newsletterJob.findMany({
    where: { status: { in: ['PENDING', 'READY_TO_SEND'] } },
    orderBy: { createdAt: 'desc' },
    take: 10
  });

  console.log(`   Jobs PENDING/READY_TO_SEND: ${allJobs.length}`);

  // 2. Traiter un job complet
  const job = await prisma.newsletterJob.findFirst({
    where: { status: 'PENDING' },
    include: {
      items: { include: { ad: true } }
    }
  });

  if (!job) {
    console.log('   ✗ Aucun job PENDING trouvé à traiter');
    console.log('\nCréation d\'un nouveau job pour le test...');

    // Créer un job de test
    const testJob = await prisma.newsletterJob.create({
      data: {
        configId: 'test-config-fr-daily',
        country: 'FR',
        departmentCode: '75',
        scheduledAt: new Date(),
        status: 'PENDING'
      }
    });

    console.log(`   ✓ Job créé: ${testJob.id.substring(0, 8)}...`);

    // Récupérer les annonces
    const ads = await prisma.ad.findMany({
      where: {
        status: 'PUBLISHED',
        country: 'FR',
        OR: [
          { department: 'All' },
          { department: '75' },
          { department: { contains: '75' } }
        ]
      },
      take: 10
    });

    console.log(`   ✓ ${ads.length} annonces trouvées`);

    // Ajouter les items
    for (const ad of ads) {
      await prisma.newsletterItem.create({
        data: {
          jobId: testJob.id,
          adId: ad.id,
          type: 'CLIENT',
          position: 0 // sera mis à jour
        }
      });
    }

    console.log(`   ✓ Items ajoutés au job`);

    // Recharger le job
    const updatedJob = await prisma.newsletterJob.findUnique({
      where: { id: testJob.id },
      include: { items: { include: { ad: true } } }
    });

    if (updatedJob) {
      await processJob(updatedJob);
    }
  } else {
    console.log(`   ✓ Job trouvé: ${job.id.substring(0, 8)}... (${job.country}/${job.departmentCode})`);
    console.log(`   ✓ Items: ${job.items.length}`);
    await processJob(job);
  }

  console.log('\n=== Test terminé avec succès ===\n');
}

async function processJob(job: any) {
  console.log(`\n🔄 Traitement du job ${job.id.substring(0, 8)}...`);

  // 1. Générer le HTML
  const html = generateHTML(job, job.items);
  console.log(`   ✓ HTML généré (${html.length} caractères)`);

  // 2. Mettre à jour le job
  const updated = await prisma.newsletterJob.update({
    where: { id: job.id },
    data: {
      generatedHtml: html,
      htmlGeneratedAt: new Date(),
      status: 'READY_TO_SEND'
    }
  });
  console.log(`   ✓ Statut mis à jour: ${updated.status}`);

  // 3. Sauvegarder dans un fichier
  const filename = `/tmp/newsletter-${updated.country}-${updated.departmentCode}-${Date.now()}.html`;
  await fs.writeFile(filename, html);
  console.log(`   ✓ Fichier créé: ${filename}`);

  // 4. Simuler l'envoi (juste marquer comme envoyé)
  const sent = await prisma.newsletterJob.update({
    where: { id: job.id },
    data: {
      status: 'SENT',
      sentAt: new Date()
    }
  });
  console.log(`   ✓ Job marqué comme envoyé: ${sent.status}`);

  // 5. Afficher un résumé
  console.log('\n📋 Résumé du job traité:');
  console.log(`   ID: ${sent.id}`);
  console.log(`   Pays/Dépt: ${sent.country}/${sent.departmentCode}`);
  console.log(`   Statut: ${sent.status}`);
  console.log(`   Créé le: ${sent.createdAt}`);
  console.log(`   Prévu le: ${sent.scheduledAt}`);
  console.log(`   Envoyé le: ${sent.sentAt}`);
  console.log(`   HTML généré: ${sent.generatedHtml ? 'Oui (' + sent.generatedHtml.length + ' car.)' : 'Non'}`);

  // 6. Vérifier les abonnés du département
  const subscribersCount = await prisma.subscriber.count({
    where: {
      status: 'ACTIVE',
      country: sent.country,
      department: sent.departmentCode
    }
  });
  console.log(`   Abonnés dans ce département: ${subscribersCount}`);

  console.log(`\n✅ Ce job aurait été envoyé à ${subscribersCount} abonnés`);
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

testCompleteSystem()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
