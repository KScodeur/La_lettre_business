import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testGenerateHTML() {
  console.log('\n=== Test: Génération du HTML de Newsletter ===\n');

  // 1. Récupérer un job avec des items
  const job = await prisma.newsletterJob.findFirst({
    where: {
      status: 'PENDING',
      items: { some: {} }
    },
    include: {
      items: {
        include: { ad: true }
      }
    }
  });

  if (!job) {
    console.log('Aucun job PENDING avec items trouvé');
    return;
  }

  console.log(`Job: ${job.id.substring(0, 8)}... (${job.country}/${job.departmentCode})`);
  console.log(`Items: ${job.items.length}`);

  // 2. Simuler la génération du HTML
  const html = generateNewsletterHTML(job, job.items);

  console.log(`\n✓ HTML généré (${html.length} caractères)`);

  // 3. Sauvegarder le HTML dans le job
  const updated = await prisma.newsletterJob.update({
    where: { id: job.id },
    data: {
      generatedHtml: html,
      htmlGeneratedAt: new Date(),
      status: 'READY_TO_SEND'
    }
  });

  console.log(`✓ Job mis à jour: ${updated.status}`);

  // 4. Afficher un aperçu du HTML
  console.log('\n=== Aperçu du HTML (premiers 500 caractères) ===');
  console.log(html.substring(0, 500) + '...\n');

  // 5. Sauvegarder le HTML dans un fichier
  const fs = await import('fs/promises');
  const filename = `/tmp/newsletter-${job.country}-${job.departmentCode}-${Date.now()}.html`;
  await fs.writeFile(filename, html);
  console.log(`✓ HTML sauvegardé dans: ${filename}`);

  console.log('\n=== Test terminé ===\n');
}

function generateNewsletterHTML(job: any, items: any[]) {
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  let itemsHTML = items.map((item, i) => {
    const ad = item.ad;
    return `
      <div style="background: ${ad.isPremium ? '#fff9e6' : '#ffffff'}; border: 1px solid ${ad.isPremium ? '#ffd700' : '#e0e0e0'}; border-radius: 8px; padding: 20px; margin-bottom: 15px;">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
          <h3 style="margin: 0; color: #333; font-size: 18px;">${ad.title}</h3>
          ${ad.isPremium ? '<span style="background: #ffd700; color: #333; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold;">PREMIUM</span>' : ''}
        </div>
        <p style="margin: 0 0 10px 0; color: #666; font-size: 14px; line-height: 1.5;">${ad.body}</p>
        ${ad.department ? `<p style="margin: 0; font-size: 12px; color: #999;">📍 ${ad.department === 'All' ? 'France entière' : ad.department}</p>` : ''}
        ${ad.price ? `<p style="margin: 5px 0 0 0; font-size: 16px; font-weight: bold; color: #2ecc71;">${ad.price}</p>` : ''}
      </div>
    `;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Newsletter Business Newsletter - ${job.departmentCode}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px;">
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #3498db;">
      <h1 style="margin: 0; color: #3498db; font-size: 28px;">Business Newsletter</h1>
      <p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">Votre quotidien économique</p>
      <p style="margin: 5px 0 0 0; color: #999; font-size: 12px;">${today} • Département ${job.departmentCode}</p>
    </div>

    <!-- Contenu -->
    <div style="margin-bottom: 30px;">
      <h2 style="color: #333; font-size: 20px; margin-bottom: 15px;">📰 Les Offres du Jour</h2>
      ${itemsHTML}
    </div>

    <!-- Footer -->
    <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e0e0e0; color: #999; font-size: 12px;">
      <p style="margin: 0;">Vous recevez cet email car vous êtes abonné à Business Newsletter.</p>
      <p style="margin: 5px 0 0 0;">
        <a href="{{unsubscribeUrl}}" style="color: #3498db; text-decoration: none;">Se désabonner</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

testGenerateHTML()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
