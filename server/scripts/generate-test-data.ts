import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Générateurs de données aléatoires
const randomEmail = () => `test-${crypto.randomBytes(4).toString('hex')}@example.com`;
const randomDate = (start: Date, end: Date) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

// Nettoyer les données de test
async function cleanupTestData() {
  console.log('🧹 Nettoyage des données de test...');

  await prisma.newsletterOpen.deleteMany({});
  await prisma.trackedLink.deleteMany({});
  await prisma.newsletterItem.deleteMany({});
  await prisma.newsletterJob.deleteMany({});
  await prisma.newsletterConfig.deleteMany({});
  await prisma.newsletterTemplate.deleteMany({});
  await prisma.affiliateOffer.deleteMany({});
  await prisma.subscriber.deleteMany({});
  await prisma.ad.deleteMany({});
  await prisma.transaction.deleteMany({});
  await prisma.emailProvider.deleteMany({});
  await prisma.user.deleteMany({
    where: {
      email: {
        startsWith: 'test-',
      },
    },
  });

  console.log('✅ Données nettoyées');
}

// Créer les utilisateurs de test
async function createTestUsers() {
  console.log('👥 Création des utilisateurs de test...');

  const passwordHash = await bcrypt.hash('Test1234!', 10);

  // Admins
  const admins = await Promise.all([
    prisma.user.create({
      data: {
        email: 'test-admin@example.com',
        passwordHash,
        name: 'Admin Test',
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    }),
    prisma.user.create({
      data: {
        email: 'test-admin2@example.com',
        passwordHash,
        name: 'Admin Test 2',
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    }),
  ]);

  // Annonceurs
  const advertisers = await Promise.all([
    prisma.user.create({
      data: {
        email: 'test-advertiser@example.com',
        passwordHash,
        name: 'Entreprise Test SA',
        companyName: 'Entreprise Test',
        siret: '12345678900012',
        vatNumber: 'FR12345678901',
        role: 'ADVERTISER',
        status: 'ACTIVE',
        credits: 1000,
      },
    }),
    ...Array.from({ length: 9 }, (_, i) =>
      prisma.user.create({
        data: {
          email: randomEmail(),
          passwordHash,
          name: `Entreprise ${i + 1}`,
          companyName: `Société ${i + 1} SAS`,
          siret: `${Math.floor(Math.random() * 900000000) + 100000000}00012`,
          role: 'ADVERTISER',
          status: 'ACTIVE',
          credits: Math.floor(Math.random() * 5000) + 500,
        },
      })
    ),
  ]);

  // Abonnés
  const departments = ['75', '13', '69', '31', '06', '33', '44', '67', '59'];
  const subscribers = await Promise.all(
    Array.from({ length: 500 }, (_, i) =>
      prisma.subscriber.create({
        data: {
          email: randomEmail(),
          status: 'ACTIVE',
          unsubscribeToken: crypto.randomBytes(16).toString('hex'),
          country: 'FR',
          department: departments[i % departments.length],
          subscribedAt: randomDate(new Date('2024-01-01'), new Date()),
          consentIP: '127.0.0.1',
          consentAt: new Date(),
          emailsSent: Math.floor(Math.random() * 50),
          emailsOpened: Math.floor(Math.random() * 30),
          emailsClicked: Math.floor(Math.random() * 15),
        },
      })
    )
  );

  console.log(`✅ ${admins.length} admins créés`);
  console.log(`✅ ${advertisers.length} annonceurs créés`);
  console.log(`✅ ${subscribers.length} abonnés créés`);

  return { admins, advertisers, subscribers };
}

// Créer les annonces de test
async function createTestAds(advertisers: any[]) {
  console.log('📝 Création des annonces de test...');

  const departments = ['All', '75', '13', '69', '31', '06', '33', '44', '67', '59'];
  const sectors = ['Commerce', 'Services', 'Technologie', 'Santé', 'Immobilier', 'Restauration'];
  const statuses: ('PUBLISHED' | 'PENDING' | 'DRAFT' | 'SCHEDULED')[] = ['PUBLISHED', 'PENDING', 'DRAFT', 'SCHEDULED'];

  const ads = [];

  for (const advertiser of advertisers) {
    const adCount = Math.floor(Math.random() * 5) + 1;

    for (let i = 0; i < adCount; i++) {
      const isPremium = Math.random() > 0.7;
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const department = departments[Math.floor(Math.random() * departments.length)];

      const ad = await prisma.ad.create({
        data: {
          userId: advertiser.id,
          title: `Offre test ${i + 1} - ${advertiser.companyName || advertiser.name}`,
          body: 'Ceci est une annonce de test pour valider le fonctionnement de la plateforme.',
          department,
          sector: sectors[Math.floor(Math.random() * sectors.length)],
          price: Math.floor(Math.random() * 10000) + 100,
          status,
          clicks: Math.floor(Math.random() * 1000),
          ctr: Math.random() * 10,
          isPremium,
          targetUrl: `https://example.com/ad/${crypto.randomBytes(4).toString('hex')}`,
          ctaText: 'En savoir plus',
          imageUrl: `https://via.placeholder.com/600x400?text=Ad+${i + 1}`,
          country: 'FR',
          startDate: status === 'SCHEDULED' ? randomDate(new Date(), new Date('2025-12-31')) : randomDate(new Date('2024-01-01'), new Date()),
          dailyClicks: Array.from({ length: 30 }, () => Math.floor(Math.random() * 50)),
          createdAt: randomDate(new Date('2024-01-01'), new Date()),
        },
      });

      ads.push(ad);
    }
  }

  console.log(`✅ ${ads.length} annonces créées`);
  return ads;
}

// Créer les affiliations de test
async function createTestAffiliates() {
  console.log('🏷️ Création des affiliations de test...');

  const affiliates = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      prisma.affiliateOffer.create({
        data: {
          title: `Offre d'affiliation ${i + 1}`,
          body: 'Découvrez notre offre exclusive avec réduction exceptionnelle !',
          ctaText: 'Profiter de l\'offre',
          targetUrl: `https://example.com/affiliate/${i + 1}`,
          imageUrl: `https://via.placeholder.com/600x400?text=Affiliate+${i + 1}`,
          countries: ['All'],
          departments: i % 2 === 0 ? ['All'] : ['75', '13', '69'],
          active: Math.random() > 0.2,
          priority: Math.floor(Math.random() * 10) + 1,
          rotationEnabled: true,
          servedCount: Math.floor(Math.random() * 500),
          lastServedAt: Math.random() > 0.5 ? new Date() : null,
        },
      })
    )
  );

  console.log(`✅ ${affiliates.length} affiliations créées`);
  return affiliates;
}

// Créer les configurations de newsletters
async function createTestNewsletterConfigs() {
  console.log('📰 Création des configurations de newsletters...');

  // Créer les configs séquentiellement pour éviter les conflits d'unique constraint
  const config1 = await prisma.newsletterConfig.upsert({
    where: { country: 'FR' },
    create: {
      id: 'test-config-fr-daily',
      country: 'FR',
      frequency: 'daily',
      time: '09:00',
      timezone: 'Europe/Paris',
      active: true,
    },
    update: {
      frequency: 'daily',
      time: '09:00',
      timezone: 'Europe/Paris',
      active: true,
    },
  });

  const config2 = await prisma.newsletterConfig.create({
    data: {
      id: 'test-config-be-weekly',
      country: 'BE',
      frequency: 'weekly',
      day: 'Tuesday',
      time: '08:00',
      timezone: 'Europe/Brussels',
      active: false,
    },
  });

  const configs = [config1, config2];

  console.log(`✅ ${configs.length} configurations créées`);
  return configs;
}

// Créer les templates de newsletters
async function createTestTemplates() {
  console.log('🎨 Création des templates de newsletters...');

  const template = await prisma.newsletterTemplate.create({
    data: {
      name: 'Template Test',
      slug: 'template-test',
      description: 'Template pour les tests',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
            .header { background-color: #007bff; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; }
            .item { border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin: 10px 0; }
            .item h3 { margin: 0 0 10px 0; color: #333; }
            .item p { color: #666; margin: 10px 0; }
            .button { display: inline-block; background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
            .footer { background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 12px; color: #999; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Newsletter {{job.config.country}}</h1>
            </div>
            <div class="content">
              {{#each items}}
                <div class="item">
                  <h3>{{this.title}}</h3>
                  <p>{{this.body}}</p>
                  <a href="{{this.link}}" class="button">{{this.cta}}</a>
                </div>
              {{/each}}
            </div>
            <div class="footer">
              <p>Vous recevez cet email car vous êtes abonné à notre newsletter.</p>
              <p>Pour vous désabonner, cliquez sur le lien ci-dessous.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      isActive: true,
      version: 1,
    },
  });

  console.log('✅ Template créé');
  return template;
}

// Créer les providers d'emails de test
async function createTestEmailProviders() {
  console.log('📧 Création des providers d\'emails de test...');

  const providers = await Promise.all([
    // SendGrid (mock)
    prisma.emailProvider.create({
      data: {
        name: 'SendGrid Test',
        type: 'SENDGRID',
        active: true,
        priority: 10,
        dailyLimit: 100,
        sendgridApiKey: process.env.SENDGRID_API_KEY || 'SG.test',
      },
    }),
    // SMTP (mock)
    prisma.emailProvider.create({
      data: {
        name: 'SMTP Test',
        type: 'SMTP',
        active: false,
        priority: 5,
        dailyLimit: 50,
        smtpHost: 'smtp.example.com',
        smtpPort: 587,
        smtpSecure: false,
        smtpUser: 'test@example.com',
        smtpPassword: 'password123',
        smtpFrom: 'noreply@example.com',
      },
    }),
    // Export HTML
    prisma.emailProvider.create({
      data: {
        name: 'Export HTML Test',
        type: 'EXPORT_ONLY',
        active: true,
        priority: 1,
      },
    }),
    // Webhook
    prisma.emailProvider.create({
      data: {
        name: 'Webhook Test',
        type: 'WEBHOOK',
        active: false,
        priority: 3,
        webhookUrl: 'https://example.com/webhook/email',
        webhookHeaders: {
          'Authorization': 'Bearer test-token',
          'X-Custom-Header': 'test-value',
        },
      },
    }),
  ]);

  console.log(`✅ ${providers.length} providers créés`);
  return providers;
}

// Fonction principale
async function main() {
  const startTime = Date.now();

  try {
    console.log('🚀 Génération des données de test...\n');

    await cleanupTestData();

    const users = await createTestUsers();
    const ads = await createTestAds(users.advertisers);
    const affiliates = await createTestAffiliates();
    const newsletterConfigs = await createTestNewsletterConfigs();
    const template = await createTestTemplates();
    const emailProviders = await createTestEmailProviders();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log('\n✅ Données de test générées avec succès !');
    console.log('\n📊 Résumé :');
    console.log(`   👥 Utilisateurs : ${users.admins.length + users.advertisers.length}`);
    console.log(`      └─ Admins : ${users.admins.length}`);
    console.log(`      └─ Annonceurs : ${users.advertisers.length}`);
    console.log(`   📧 Abonnés : ${users.subscribers.length}`);
    console.log(`   📝 Annonces : ${ads.length}`);
    console.log(`   🏷️ Affiliations : ${affiliates.length}`);
    console.log(`   📰 Configs newsletters : ${newsletterConfigs.length}`);
    console.log(`   🎨 Templates : ${1}`);
    console.log(`   📧 Providers emails : ${emailProviders.length}`);
    console.log(`\n⏱️ Durée : ${duration}s`);

    console.log('\n🔑 Credentials de test :');
    console.log('   └─ Admin: test-admin@example.com / Test1234!');
    console.log('   └─ Annonceur: test-advertiser@example.com / Test1234!');

    console.log('\n💡 Commandes utiles :');
    console.log('   npm run test:e2e        # Lancer les tests E2E');
    console.log('   npm run test:perf       # Lancer les tests de performance');
    console.log('   npm run test:load       # Lancer les tests de charge');

  } catch (error) {
    console.error('❌ Erreur lors de la génération des données:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
