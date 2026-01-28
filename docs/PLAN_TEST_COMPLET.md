# Plan de Test Complet - Business 2.0

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Stratégie de test](#stratégie-de-test)
3. [Données de test](#données-de-test)
4. [Tests fonctionnels](#tests-fonctionnels)
5. [Tests de performance](#tests-de-performance)
6. [Tests d'intégration](#tests-dintégration)
7. [Tests de sécurité](#tests-de-sécurité)
8. [Scénarios de bout en bout](#scénarios-de-bout-en-bout)
9. [Métriques et validation](#métriques-et-validation)

---

## Vue d'ensemble

### Objectifs
- ✅ Valider toutes les fonctionnalités de la plateforme
- ✅ Mesurer les performances sous charge
- ✅ Identifier les goulots d'étranglement
- ✅ Vérifier la stabilité du système
- ✅ Tester le système multi-provider d'emails

### Périmètre
- Frontend : Navigation, CRUD, formulaires, authentification
- Backend : API, base de données, queue, cron
- Système d'emails : Providers, newsletters, tracking
- Analytics : Statistiques, rapports

---

## Stratégie de test

### Types de tests

| Type | Outil | Objectif | Fréquence |
|------|-------|----------|-----------|
| **Tests unitaires** | Vitest | Fonctions isolées | À chaque commit |
| **Tests d'intégration** | Supertest | API endpoints | À chaque commit |
| **Tests E2E** | Playwright | Flux utilisateur | Quotidien |
| **Tests de charge** | k6 | Performance | Hebdomadaire |
| **Tests de sécurité** | OWASP ZAP | Vulnérabilités | Mensuel |

### Environnements

```
┌─────────────────────────────────────────────────┐
│               Local (Dev)                       │
│  • Tests unitaires                              │
│  • Tests d'intégration rapides                  │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│            Staging (Pre-prod)                   │
│  • Tests E2E complets                           │
│  • Tests de performance                         │
│  • Tests de charge                              │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│          Production (Monitoring)                │
│  • Tests de smoke (post-déploiement)            │
│  • Monitoring en continu                        │
└─────────────────────────────────────────────────┘
```

---

## Données de test

### Structure des données mock

```typescript
// Données de référence pour les tests
interface MockData {
  users: {
    admins: User[];
    advertisers: User[];
    subscribers: Subscriber[];
  };
  ads: Ad[];
  newsletters: {
    configs: NewsletterConfig[];
    jobs: NewsletterJob[];
    templates: NewsletterTemplate[];
  };
  affiliates: AffiliateOffer[];
  emailProviders: EmailProvider[];
  analytics: {
    trackedLinks: TrackedLink[];
    opens: NewsletterOpen[];
  };
}
```

### Script de génération des données

📁 `server/scripts/generate-test-data.ts`

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Générateurs de données aléatoires
const randomEmail = () => `test-${crypto.randomBytes(4).toString('hex')}@example.com`;
const randomPhone = () => `0${Math.floor(Math.random() * 700000000) + 600000000}`;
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
  await prisma.affiliateOffer.deleteMany({});
  await prisma.subscriber.deleteMany({});
  await prisma.ad.deleteMany({});
  await prisma.transaction.deleteMany({});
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
    ...Array.from({ length: 9 }, () =>
      prisma.user.create({
        data: {
          email: randomEmail(),
          passwordHash,
          name: `Entreprise ${Math.floor(Math.random() * 1000)}`,
          companyName: `Société ${Math.floor(Math.random() * 1000)} SAS`,
          siret: `${Math.floor(Math.random() * 900000000) + 100000000}00012`,
          role: 'ADVERTISER',
          status: 'ACTIVE',
          credits: Math.floor(Math.random() * 5000) + 500,
        },
      })
    ),
  ]);

  // Abonnés
  const departments = ['75', '13', '69', '31', '06', '33', '44', '67', '59', 'All'];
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
  const sectors = ['Commerce', 'Services', 'Technologie', 'Santé', 'Immobilier'];
  const statuses = ['PUBLISHED', 'PENDING', 'DRAFT', 'SCHEDULED'];

  const ads = [];

  for (const advertiser of advertisers) {
    const adCount = Math.floor(Math.random() * 5) + 1;

    for (let i = 0; i < adCount; i++) {
      const isPremium = Math.random() > 0.7;
      const ad = await prisma.ad.create({
        data: {
          userId: advertiser.id,
          title: `Offre test ${i + 1} - ${advertiser.name}`,
          body: 'Ceci est une annonce de test pour valider le fonctionnement de la plateforme.',
          department: departments[Math.floor(Math.random() * departments.length)],
          sector: sectors[Math.floor(Math.random() * sectors.length)],
          price: Math.floor(Math.random() * 10000) + 100,
          status: statuses[Math.floor(Math.random() * statuses.length)] as any,
          clicks: Math.floor(Math.random() * 1000),
          ctr: Math.random() * 10,
          isPremium,
          targetUrl: `https://example.com/ad/${crypto.randomBytes(4).toString('hex')}`,
          ctaText: 'En savoir plus',
          imageUrl: `https://via.placeholder.com/600x400?text=Ad+${i + 1}`,
          country: 'FR',
          startDate: randomDate(new Date('2024-01-01'), new Date()),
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
          departments: [i % 2 === 0 ? 'All' : '75,13,69'],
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

  const configs = await Promise.all([
    prisma.newsletterConfig.create({
      data: {
        id: 'test-config-fr-daily',
        country: 'FR',
        frequency: 'daily',
        day: null,
        time: '09:00',
        timezone: 'Europe/Paris',
        active: true,
      },
    }),
    prisma.newsletterConfig.create({
      data: {
        id: 'test-config-fr-weekly',
        country: 'FR',
        frequency: 'weekly',
        day: 'Monday',
        time: '09:00',
        timezone: 'Europe/Paris',
        active: true,
      },
    }),
    prisma.newsletterConfig.create({
      data: {
        id: 'test-config-be-weekly',
        country: 'BE',
        frequency: 'weekly',
        day: 'Tuesday',
        time: '08:00',
        timezone: 'Europe/Brussels',
        active: false,
      },
    }),
  ]);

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
          <style>
            body { font-family: Arial, sans-serif; }
            .container { max-width: 600px; margin: 0 auto; }
            .item { border: 1px solid #e0e0e0; padding: 20px; margin: 10px 0; }
            .button { background: #007bff; color: white; padding: 10px 20px; text-decoration: none; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Newsletter {{job.config.country}}</h1>
            {{#each items}}
              <div class="item">
                <h3>{{this.title}}</h3>
                <p>{{this.body}}</p>
                <a href="{{this.link}}" class="button">{{this.cta}}</a>
              </div>
            {{/each}}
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
  ]);

  console.log(`✅ ${providers.length} providers créés`);
  return providers;
}

// Fonction principale
async function main() {
  try {
    console.log('🚀 Génération des données de test...\n');

    await cleanupTestData();

    const users = await createTestUsers();
    const ads = await createTestAds(users.advertisers);
    const affiliates = await createTestAffiliates();
    const newsletterConfigs = await createTestNewsletterConfigs();
    const template = await createTestTemplates();
    const emailProviders = await createTestEmailProviders();

    console.log('\n✅ Données de test générées avec succès !');
    console.log('\n📊 Résumé :');
    console.log(`   👥 Utilisateurs : ${users.admins.length + users.advertisers.length}`);
    console.log(`   📧 Abonnés : ${users.subscribers.length}`);
    console.log(`   📝 Annonces : ${ads.length}`);
    console.log(`   🏷️ Affiliations : ${affiliates.length}`);
    console.log(`   📰 Configs newsletters : ${newsletterConfigs.length}`);
    console.log(`   📧 Providers emails : ${emailProviders.length}`);

    // Credentials
    console.log('\n🔑 Credentials de test :');
    console.log('   Admin: test-admin@example.com / Test1234!');
    console.log('   Annonceur: test-advertiser@example.com / Test1234!');

  } catch (error) {
    console.error('❌ Erreur lors de la génération des données:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
```

---

## Tests fonctionnels

### Suite de tests E2E

📁 `tests/e2e/complete.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
const API_URL = process.env.API_URL || 'http://localhost:3000';

// Helpers
const login = async (page, email: string, password: string) => {
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard');
};

test.describe('Business 2.0 - Suite complète', () => {

  // ============================================
  // TESTS D'AUTHENTIFICATION
  // ============================================
  test.describe('Authentification', () => {
    test('doit permettre à un admin de se connecter', async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
      await expect(page).toHaveURL(/.*dashboard/);
      await expect(page.locator('text=Admin Console')).toBeVisible();
    });

    test('doit rejeter les identifiants invalides', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`);
      await page.fill('input[name="email"]', 'invalid@example.com');
      await page.fill('input[name="password"]', 'wrongpassword');
      await page.click('button[type="submit"]');
      await expect(page.locator('text=Invalid credentials')).toBeVisible();
    });

    test('doit permettre la déconnexion', async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
      await page.click('[data-testid="logout-button"]');
      await expect(page).toHaveURL(/.*login/);
    });
  });

  // ============================================
  // TESTS ADMIN - GESTION DES UTILISATEURS
  // ============================================
  test.describe('Admin - Gestion des utilisateurs', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
      await page.goto(`${BASE_URL}/admin/users`);
    });

    test('doit afficher la liste des utilisateurs', async ({ page }) => {
      await expect(page.locator('table tbody tr')).toHaveCountGreaterThan(0);
    });

    test('doit permettre de bannir un utilisateur', async ({ page }) => {
      await page.click('table tbody tr:first-child button:has-text("Bannir")');
      await page.click('button:has-text("Confirmer")');
      await expect(page.locator('text=Utilisateur banni')).toBeVisible();
    });

    test('doit permettre de changer le rôle d\'un utilisateur', async ({ page }) => {
      await page.click('table tbody tr:first-child button:has-text("Modifier")');
      await page.selectOption('select[name="role"]', 'ADMIN');
      await page.click('button:has-text("Enregistrer")');
      await expect(page.locator('text=Rôle mis à jour')).toBeVisible();
    });
  });

  // ============================================
  // TESTS ADMIN - ANNONCES
  // ============================================
  test.describe('Admin - Gestion des annonces', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
    });

    test('doit afficher le tableau de bord des annonces', async ({ page }) => {
      await page.goto(`${BASE_URL}/admin/inventory`);

      // Vérifier les KPIs
      await expect(page.locator('text=Annonces totales')).toBeVisible();
      await expect(page.locator('text=En attente')).toBeVisible();
      await expect(page.locator('text=Publiées')).toBeVisible();
    });

    test('doit permettre d\'approuver une annonce', async ({ page }) => {
      await page.goto(`${BASE_URL}/admin/inventory`);
      await page.click('button:has-text("En attente"):first');

      // Cliquer sur "Approuver" pour la première annonce en attente
      const approveButton = page.locator('table tbody tr').filter({ hasText: 'PENDING' }).first();
      await approveButton.locator('button:has-text("Approuver")').click();

      await expect(page.locator('text=Annonce approuvée')).toBeVisible();
    });

    test('doit permettre de rejeter une annonce', async ({ page }) => {
      await page.goto(`${BASE_URL}/admin/inventory`);

      const rejectButton = page.locator('table tbody tr').filter({ hasText: 'PENDING' }).first();
      await rejectButton.locator('button:has-text("Rejeter")').click();

      // Entrer une raison
      await page.fill('textarea[name="reason"]', 'Non conforme aux règles');
      await page.click('button:has-text("Confirmer")');

      await expect(page.locator('text=Annonce rejetée')).toBeVisible();
    });
  });

  // ============================================
  // TESTS ADMIN - NEWSLETTERS
  // ============================================
  test.describe('Admin - Newsletters', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
      await page.goto(`${BASE_URL}/admin/newsletters`);
    });

    test('doit afficher les configurations de newsletters', async ({ page }) => {
      await expect(page.locator('text=Configuration & Planning')).toBeVisible();
      await expect(page.locator('text=France')).toBeVisible();
    });

    test('doit permettre de modifier une configuration', async ({ page }) => {
      await page.click('button:has-text("Modifier"):first');

      // Modifier l'heure
      await page.fill('input[name="time"]', '10:00');
      await page.click('button:has-text("Enregistrer")');

      await expect(page.locator('text=Configuration mise à jour')).toBeVisible();
    });

    test('doit afficher les jobs de newsletters', async ({ page }) => {
      await page.click('a:has-text("Historique")');

      await expect(page.locator('table tbody tr')).toBeVisible();
    });

    test('doit permettre d\'exporter le HTML d\'une newsletter', async ({ page }) => {
      await page.click('a:has-text("Historique")');

      const downloadButton = page.locator('table tbody tr:first-child button:has-text("Export")');
      await downloadButton.click();

      // Vérifier qu'un téléchargement a commencé
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        downloadButton.click(),
      ]);

      expect(download.suggestedFilename()).toMatch(/newsletter-.*\.html/);
    });
  });

  // ============================================
  // TESTS ADMIN - PROVIDERS EMAILS
  // ============================================
  test.describe('Admin - Providers Emails', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
      await page.goto(`${BASE_URL}/admin/email-providers`);
    });

    test('doit afficher la liste des providers', async ({ page }) => {
      await expect(page.locator('text=Providers d\'envoi d\'emails')).toBeVisible();
      await expect(page.locator('[data-testid="provider-card"]')).toHaveCountGreaterThan(0);
    });

    test('doit permettre de créer un nouveau provider', async ({ page }) => {
      await page.click('button:has-text("Ajouter un provider")');

      // Remplir le formulaire
      await page.fill('input[name="name"]', 'SendGrid Test 2');
      await page.selectOption('select[name="type"]', 'SENDGRID');
      await page.fill('input[name="sendgridApiKey"]', 'SG.test123');
      await page.fill('input[name="priority"]', '15');

      await page.click('button:has-text("Créer")');

      await expect(page.locator('text=Provider créé avec succès')).toBeVisible();
    });

    test('doit permettre de tester la connexion d\'un provider', async ({ page }) => {
      const providerCard = page.locator('[data-testid="provider-card"]').first();
      await providerCard.locator('button:has-text("Tester")').click();

      // Attendre le résultat
      await expect(page.locator('text=Connexion réussie')).toBeVisible();
    });

    test('doit permettre de modifier un provider', async ({ page }) => {
      const providerCard = page.locator('[data-testid="provider-card"]').first();
      await providerCard.locator('button:has-text("Modifier")').click();

      await page.fill('input[name="priority"]', '20');
      await page.click('button:has-text("Mettre à jour")');

      await expect(page.locator('text=Provider mis à jour')).toBeVisible();
    });

    test('doit permettre de changer la priorité', async ({ page }) => {
      const providerCard = page.locator('[data-testid="provider-card"]').first();

      const priorityBefore = await providerCard.locator('[data-testid="priority-value"]').textContent();

      await providerCard.locator('button[aria-label="Augmenter la priorité"]').click();

      const priorityAfter = await providerCard.locator('[data-testid="priority-value"]').textContent();

      expect(parseInt(priorityAfter!)).toBe(parseInt(priorityBefore!) + 1);
    });

    test('doit permettre d\'activer/désactiver un provider', async ({ page }) => {
      const providerCard = page.locator('[data-testid="provider-card"]').first();
      await providerCard.locator('input[type="checkbox"]').click();

      await expect(page.locator('text=Statut du provider mis à jour')).toBeVisible();
    });

    test('doit afficher les statistiques d\'un provider', async ({ page }) => {
      const providerCard = page.locator('[data-testid="provider-card"]').first();
      await providerCard.locator('button:has-text("Détails")').click();

      await expect(page.locator('text=Statistiques détaillées')).toBeVisible();
      await expect(page.locator('text=Taux de délivrabilité')).toBeVisible();
      await expect(page.locator('text=Taux d\'ouverture')).toBeVisible();
    });
  });

  // ============================================
  // TESTS ANNONCEUR
  // ============================================
  test.describe('Annonceur - Création d\'annonces', () => {
    test('doit permettre de créer une annonce', async ({ page }) => {
      await login(page, 'test-advertiser@example.com', 'Test1234!');

      await page.goto(`${BASE_URL}/create-ad`);

      // Remplir le formulaire
      await page.fill('input[name="title"]', 'Test Ad E2E');
      await page.fill('textarea[name="body"]', 'Description de l\'annonce de test');
      await page.selectOption('select[name="department"]', '75');
      await page.selectOption('select[name="sector"]', 'Commerce');
      await page.fill('input[name="price"]', '1000');
      await page.fill('input[name="targetUrl"]', 'https://example.com/test');

      await page.click('button:has-text("Créer l\'annonce")');

      await expect(page.locator('text=Annonce créée avec succès')).toBeVisible();
    });

    test('doit afficher le tableau de bord de l\'annonceur', async ({ page }) => {
      await login(page, 'test-advertiser@example.com', 'Test1234!');

      await expect(page.locator('text=Mes Annonces')).toBeVisible();
      await expect(page.locator('text=Crédits disponibles')).toBeVisible();
    });
  });

  // ============================================
  // TESTS ABONNÉS
  // ============================================
  test.describe('Abonnés - Inscription', () => {
    test('doit permettre de s\'inscrire à la newsletter', async ({ page }) => {
      await page.goto(`${BASE_URL}/subscribe`);

      const randomEmail = `test-${Date.now()}@example.com`;

      await page.fill('input[name="email"]', randomEmail);
      await page.selectOption('select[name="country"]', 'FR');
      await page.selectOption('select[name="department"]', '75');
      await page.click('input[type="checkbox"]'); // Consentement
      await page.click('button:has-text("S\'inscrire")');

      await expect(page.locator('text=Inscription réussie')).toBeVisible();
    });

    test('doit permettre de se désabonner', async ({ page }) => {
      // Créer un abonné avec un token connu
      const testToken = 'test-unsubscribe-token-123';

      await page.goto(`${BASE_URL}/subscribers/unsubscribe/${testToken}`);

      await page.click('button:has-text("Confirmer le désabonnement")');

      await expect(page.locator('text=Vous êtes désabonné')).toBeVisible();
    });
  });

  // ============================================
  // TESTS D'IMPORT CSV
  // ============================================
  test.describe('Admin - Import CSV', () => {
    test('doit permettre d\'importer des annonces via CSV', async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
      await page.goto(`${BASE_URL}/admin/inventory`);

      await page.click('button:has-text("Import CSV")');

      // Uploader un fichier CSV de test
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles('tests/fixtures/test_ads_valid.csv');

      await page.click('button:has-text("Importer")');

      // Attendre la fin de l'import
      await page.waitForTimeout(5000);

      await expect(page.locator('text=Import terminé')).toBeVisible();
    });

    test('doit rejeter un CSV invalide', async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');
      await page.goto(`${BASE_URL}/admin/inventory`);

      await page.click('button:has-text("Import CSV")');

      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles('tests/fixtures/test_ads_invalid.csv');

      await page.click('button:has-text("Importer")');

      await expect(page.locator('text=Erreurs de validation')).toBeVisible();
    });
  });

  // ============================================
  // TESTS API
  // ============================================
  test.describe('API Endpoints', () => {
    test('GET /api/ads - doit retourner la liste des annonces', async ({ request }) => {
      const response = await request.get(`${API_URL}/api/ads`);
      expect(response.status()).toBe(200);

      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('POST /api/auth/login - doit authentifier un utilisateur', async ({ request }) => {
      const response = await request.post(`${API_URL}/api/auth/login`, {
        data: {
          email: 'test-admin@example.com',
          password: 'Test1234!',
        },
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.token).toBeDefined();
    });

    test('GET /api/admin/users - doit retourner la liste des utilisateurs (admin)', async ({ request }) => {
      // D'abord se connecter
      const loginResponse = await request.post(`${API_URL}/api/auth/login`, {
        data: {
          email: 'test-admin@example.com',
          password: 'Test1234!',
        },
      });

      const { token } = await loginResponse.json();

      // Ensuite appeler l'endpoint admin
      const response = await request.get(`${API_URL}/api/admin/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('GET /api/newsletters/jobs - doit retourner les jobs de newsletters', async ({ request }) => {
      const loginResponse = await request.post(`${API_URL}/api/auth/login`, {
        data: {
          email: 'test-admin@example.com',
          password: 'Test1234!',
        },
      });

      const { token } = await loginResponse.json();

      const response = await request.get(`${API_URL}/api/newsletters/jobs`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('GET /api/email-providers - doit retourner les providers (admin)', async ({ request }) => {
      const loginResponse = await request.post(`${API_URL}/api/auth/login`, {
        data: {
          email: 'test-admin@example.com',
          password: 'Test1234!',
        },
      });

      const { token } = await loginResponse.json();

      const response = await request.get(`${API_URL}/api/email-providers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });
  });

  // ============================================
  // TESTS DE PERFORMANCE FRONTEND
  // ============================================
  test.describe('Performance Frontend', () => {
    test('doit charger la page admin en moins de 2 secondes', async ({ page }) => {
      const startTime = Date.now();

      await login(page, 'test-admin@example.com', 'Test1234!');
      await page.goto(`${BASE_URL}/admin/overview`);

      await page.waitForLoadState('networkidle');

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(2000);
    });

    test('doit charger la liste des annonces rapidement', async ({ page }) => {
      await login(page, 'test-admin@example.com', 'Test1234!');

      const startTime = Date.now();
      await page.goto(`${BASE_URL}/admin/inventory`);
      await page.waitForSelector('table tbody tr');

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(1500);
    });
  });
});
```

---

## Tests de performance

### Script de test de charge k6

📁 `tests/k6/newsletter-load-test.js`

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Configuration
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'test-admin@example.com';
const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || 'Test1234!';

// Options de test
export const options = {
  scenarios: {
    // Test de charge constante
    constant_load: {
      executor: 'constant-vus',
      vus: 50,
      duration: '5m',
      gracefulStop: '30s',
    },

    // Test de montée en charge
    ramp_up: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 100 },
        { duration: '5m', target: 100 },
        { duration: '2m', target: 200 },
        { duration: '5m', target: 200 },
        { duration: '2m', target: 0 },
      ],
      gracefulStop: '30s',
    },

    // Test de pointe
    spike_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 10 },
        { duration: '3m', target: 10 },
        { duration: '1m', target: 500 },
        { duration: '3m', target: 500 },
        { duration: '1m', target: 10 },
        { duration: '3m', target: 10 },
        { duration: '1m', target: 0 },
      ],
      gracefulStop: '30s',
    },
  },

  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'], // 95% des requêtes < 500ms
    http_req_failed: ['rate<0.01'], // Moins de 1% d'erreur
    errors: ['rate<0.05'],
  },
};

// Fonction helpers
function makeRequest(url, method = 'GET', body = null, headers = {}) {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };

  let response;
  if (method === 'GET') {
    response = http.get(url, params);
  } else if (method === 'POST') {
    response = http.post(url, JSON.stringify(body), params);
  } else if (method === 'PUT') {
    response = http.put(url, JSON.stringify(body), params);
  } else if (method === 'DELETE') {
    response = http.del(url, params);
  }

  const success = check(response, {
    'status is 2xx': (r) => r.status >= 200 && r.status < 300,
    'status is not 5xx': (r) => r.status < 500,
  });

  errorRate.add(!success);

  return response;
}

// Authentification
let authToken;

export function setup() {
  // Se connecter une fois pour obtenir le token
  const loginRes = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  }));

  const token = loginRes.json('token');
  return { token };
}

export default function(data) {
  authToken = data.token;

  // Scénario 1 : Accès au dashboard admin
  group('Admin Dashboard', () => {
    const response = makeRequest(
      `${BASE_URL}/api/admin/overview`,
      'GET',
      null,
      { Authorization: `Bearer ${authToken}` }
    );

    check(response, {
      'dashboard loaded': (r) => r.status === 200,
    });

    sleep(1);
  });

  // Scénario 2 : Liste des utilisateurs
  group('List Users', () => {
    const response = makeRequest(
      `${BASE_URL}/api/admin/users`,
      'GET',
      null,
      { Authorization: `Bearer ${authToken}` }
    );

    check(response, {
      'users list loaded': (r) => r.status === 200,
      'users is array': (r) => Array.isArray(r.json()),
    });

    sleep(2);
  });

  // Scénario 3 : Liste des annonces
  group('List Ads', () => {
    const response = makeRequest(
      `${BASE_URL}/api/ads`,
      'GET',
      null,
      { Authorization: `Bearer ${authToken}` }
    );

    check(response, {
      'ads list loaded': (r) => r.status === 200,
    });

    sleep(1);
  });

  // Scénario 4 : Créer une annonce (20% des utilisateurs)
  if (Math.random() < 0.2) {
    group('Create Ad', () => {
      const adData = {
        title: `Load Test Ad ${Date.now()}`,
        body: 'This is a load test ad',
        department: '75',
        sector: 'Commerce',
        country: 'FR',
        status: 'PUBLISHED',
      };

      const response = makeRequest(
        `${BASE_URL}/api/ads`,
        'POST',
        adData,
        { Authorization: `Bearer ${authToken}` }
      );

      check(response, {
        'ad created': (r) => r.status === 201,
      });

      sleep(3);
    });
  }

  // Scénario 5 : Newsletter jobs
  group('Newsletter Jobs', () => {
    const response = makeRequest(
      `${BASE_URL}/api/newsletters/jobs`,
      'GET',
      null,
      { Authorization: `Bearer ${authToken}` }
    );

    check(response, {
      'jobs loaded': (r) => r.status === 200,
    });

    sleep(1);
  });

  // Scénario 6 : Email providers
  group('Email Providers', () => {
    const response = makeRequest(
      `${BASE_URL}/api/email-providers`,
      'GET',
      null,
      { Authorization: `Bearer ${authToken}` }
    );

    check(response, {
      'providers loaded': (r) => r.status === 200,
    });

    sleep(1);
  });
}

export function teardown(data) {
  // Cleanup si nécessaire
}
```

### Tests de performance API

📁 `tests/k6/api-performance-test.js`

```javascript
import http from 'k6/http';
import { check, group } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '3m', target: 50 },
    { duration: '5m', target: 100 },
    { duration: '3m', target: 50 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<200', 'p(99)<500'],
    http_req_failed: ['rate<0.02'],
  },
};

export default function () {
  group('Health Check', () => {
    const res = http.get(`${BASE_URL}/health`);
    check(res, { 'status is 200': (r) => r.status === 200 });
  });

  group('Public Ads List', () => {
    const res = http.get(`${BASE_URL}/api/ads`);
    check(res, {
      'status is 200': (r) => r.status === 200,
      'response time < 200ms': (r) => r.timings.duration < 200,
    });
  });

  group('Newsletter Config', () => {
    const res = http.get(`${BASE_URL}/api/newsletters/configs`);
    check(res, {
      'status is 200': (r) => r.status === 200,
    });
  });
}
```

---

## Scénarios de bout en bout

### Scénario 1 : Campagne publicitaire complète

```typescript
// tests/e2e/scenarios/campaign.spec.ts

test('Campagne publicitaire complète', async ({ page }) => {
  // 1. Annonceur se connecte
  await login(page, 'test-advertiser@example.com', 'Test1234!');

  // 2. Crée une annonce
  await page.goto('/create-ad');
  await page.fill('input[name="title"]', 'Vente Privée -50%');
  await page.fill('textarea[name="body"]', 'Offre exceptionnelle sur tous nos produits !');
  await page.selectOption('select[name="department"]', 'All');
  await page.selectOption('select[name="sector"]', 'Commerce');
  await page.fill('input[name="price"]', '50000');
  await page.fill('input[name="targetUrl"]', 'https://example.com/vente-privee');
  await page.click('button:has-text("Créer")');

  // 3. Attendre l'approbation admin
  await page.goto('/dashboard');
  await expect(page.locator('text=En attente de modération')).toBeVisible();

  // 4. Admin approuve
  await page.goto('/login');
  await login(page, 'test-admin@example.com', 'Test1234!');
  await page.goto('/admin/inventory');
  await page.click('button:has-text("Approuver"):first');

  // 5. Vérifier que l'annonce est publiée
  await page.goto('/ads');
  await expect(page.locator('text=Vente Privée -50%')).toBeVisible();
});
```

### Scénario 2 : Newsletter automatique

```typescript
// tests/e2e/scenarios/newsletter-flow.spec.ts

test('Flux de newsletter automatique', async ({ page }) => {
  // 1. Admin configure une newsletter
  await login(page, 'test-admin@example.com', 'Test1234!');
  await page.goto('/admin/newsletters');

  await page.click('button:has-text("Ajouter une configuration")');
  await page.selectOption('select[name="country"]', 'FR');
  await page.selectOption('select[name="frequency"]', 'weekly');
  await page.selectOption('select[name="day"]', 'Monday');
  await page.fill('input[name="time"]', '09:00');
  await page.check('input[name="active"]');
  await page.click('button:has-text("Créer")');

  // 2. Vérifier que la configuration est active
  await expect(page.locator('text=FR - Hebdomadaire - Lundi 09:00')).toBeVisible();
  await expect(page.locator('[data-status="active"]')).toBeVisible();

  // 3. Vérifier les providers d'emails
  await page.goto('/admin/email-providers');
  await expect(page.locator('[data-testid="provider-card"]')).toHaveCountGreaterThan(0);

  // 4. Simuler le déclenchement du cron (via API)
  const cronResponse = await page.request.post('/api/test/cron-newsletter');
  expect(cronResponse.status()).toBe(200);

  // 5. Vérifier qu'un job a été créé
  await page.goto('/admin/newsletters');
  await page.click('a:has-text("Historique")');

  await expect(page.locator('table tbody tr')).toHaveCountGreaterThan(0);

  // 6. Vérifier le statut du job
  const jobStatus = await page.locator('table tbody tr:first-child [data-testid="status"]').textContent();
  expect(['PENDING', 'SENDING', 'SENT']).toContain(jobStatus);
});
```

### Scénario 3 : Fallback de provider email

```typescript
// tests/e2e/scenarios/email-fallback.spec.ts

test('Fallback automatique de provider email', async ({ page }) => {
  // 1. Créer 2 providers (un primaire, un de secours)
  await login(page, 'test-admin@example.com', 'Test1234!');
  await page.goto('/admin/email-providers');

  // Désactiver tous les providers
  await page.locator('[data-testid="provider-card"] input[type="checkbox"]').click();

  // Créer un provider SendGrid qui va échouer
  await page.click('button:has-text("Ajouter un provider")');
  await page.fill('input[name="name"]', 'SendGrid Failing');
  await page.selectOption('select[name="type"]', 'SENDGRID');
  await page.fill('input[name="sendgridApiKey"]', 'SG.invalid');
  await page.fill('input[name="priority"]', '10');
  await page.click('button:has-text("Créer")');

  // Créer un provider de secours (Export HTML)
  await page.click('button:has-text("Ajouter un provider")');
  await page.fill('input[name="name"]', 'Export HTML Fallback');
  await page.selectOption('select[name="type"]', 'EXPORT_ONLY');
  await page.fill('input[name="priority"]', '5');
  await page.click('button:has-text("Créer")');

  // 2. Envoyer une newsletter manuelle
  await page.goto('/admin/newsletters');
  await page.click('button:has-text("Envoyer une newsletter manuelle")');
  await page.selectOption('select[name="country"]', 'FR');
  await page.selectOption('select[name="department"]', '75');
  await page.click('button:has-text("Envoyer")');

  // 3. Vérifier que le fallback a fonctionné
  // Le job devrait être marqué comme envoyé malgré l'échec du provider primaire
  await expect(page.locator('text=Newsletter envoyée avec succès')).toBeVisible();

  // 4. Vérifier dans les logs que le fallback a été utilisé
  await page.goto('/admin/email-providers');
  const failingProvider = page.locator('[data-provider-name="SendGrid Failing"]');
  await failingProvider.locator('button:has-text("Détails")').click();

  await expect(page.locator('text=Échecs: 1')).toBeVisible();
});
```

---

## Métriques et validation

### Critères d'acceptation

| Métrique | Seuil minimal | Objectif | Commentaire |
|----------|---------------|----------|-------------|
| **Temps de réponse API** | < 500ms (p95) | < 200ms (p95) | Mesuré sur tous les endpoints |
| **Taux d'erreur** | < 1% | < 0.1% | En excluant les erreurs client |
| **Disponibilité** | > 99% | > 99.9% | Sur une période de 30 jours |
| **Temps de chargement frontend** | < 3s | < 1s | First Contentful Paint |
| **Temps d'envoi newsletter** | < 5min | < 2min | Pour 1000 abonnés |
| **Taux de délivrabilité** | > 95% | > 98% | Emails effectivement reçus |
| **Taux d'ouverture** | > 20% | > 30% | Sur les newsletters envoyées |
| **Concurrence (DB)** | < 50ms | < 20ms | Verrous et contentions |

### Rapport de test

```typescript
// scripts/generate-test-report.ts

interface TestReport {
  summary: {
    totalTests: number;
    passed: number;
    failed: number;
    skipped: number;
    duration: number;
    successRate: number;
  };
  performance: {
    api: {
      avgResponseTime: number;
      p95ResponseTime: number;
      p99ResponseTime: number;
      requestsPerSecond: number;
    };
    database: {
      avgQueryTime: number;
      slowQueries: number;
      connections: number;
    };
    email: {
      sentPerSecond: number;
      avgDeliveryTime: number;
      deliveryRate: number;
    };
  };
  coverage: {
    lines: number;
    functions: number;
    branches: number;
    statements: number;
  };
  issues: Array<{
    severity: 'critical' | 'high' | 'medium' | 'low';
    category: string;
    description: string;
    count: number;
  }>;
}

async function generateReport() {
  // Générer le rapport après les tests
  // Sortir en format HTML et JSON
}
```

### Checklist de recette

- [ ] **Authentification**
  - [ ] Login admin fonctionne
  - [ ] Login annonceur fonctionne
  - [ ] Login invalide est rejeté
  - [ ] Déconnexion fonctionne
  - [ ] Tokens expirent correctement

- [ ] **Gestion des utilisateurs**
  - [ ] Liste des utilisateurs s'affiche
  - [ ] Création d'utilisateur fonctionne
  - [ ] Modification d'utilisateur fonctionne
  - [ ] Bannissement fonctionne
  - [ ] Changement de rôle fonctionne

- [ ] **Annonces**
  - [ ] Création d'annonce fonctionne
  - [ ] Validation des champs fonctionne
  - [ ] Approbation admin fonctionne
  - [ ] Rejet fonctionne
  - [ ] Liste des annonces s'affiche
  - [ ] Filtres fonctionnent

- [ ] **Import CSV**
  - [ ] Import valide fonctionne
  - [ ] Erreurs sont signalées
  - [ ] Template peut être téléchargé
  - [ ] Progression s'affiche

- [ ] **Newsletters**
  - [ ] Configuration s'affiche
  - [ ] Création de config fonctionne
  - [ ] Modification de config fonctionne
  - [ ] Activation/désactivation fonctionne
  - [ ] Jobs sont créés automatiquement
  - [ ] Envoi manuel fonctionne
  - [ ] Export HTML fonctionne

- [ ] **Providers Email**
  - [ ] Liste s'affiche
  - [ ] Création fonctionne
  - [ ] Modification fonctionne
  - [ ] Suppression fonctionne
  - [ ] Test de connexion fonctionne
  - [ ] Changement de priorité fonctionne
  - [ ] Activation/désactivation fonctionne
  - [ ] Stats s'affichent

- [ ] **Performance**
  - [ ] Pages chargent en < 2s
  - [ ] API répond en < 500ms (p95)
  - [ ] Pas de fuite de mémoire
  - [ ] Base de données performe bien
  - [ ] Emails s'envoient rapidement

- [ ] **Sécurité**
  - [ ] SQL injection est bloquée
  - [ ] XSS est bloqué
  - [ ] CSRF est protégé
  - [ ] Mots de passe sont hashés
  - [ ] Tokens sont sécurisés

---

## Exécution des tests

### Commandes

```bash
# Installer les dépendances de test
npm install -D @playwright/test k6

# Générer les données de test
npm run test:generate-data

# Tests unitaires
npm run test:unit

# Tests d'intégration
npm run test:integration

# Tests E2E
npm run test:e2e

# Tests de performance (léger)
npm run test:perf:light

# Tests de charge (lourd)
npm run test:load

# Tous les tests
npm run test:all
```

### Package.json

```json
{
  "scripts": {
    "test:generate-data": "tsx server/scripts/generate-test-data.ts",
    "test:unit": "vitest run",
    "test:unit:watch": "vitest",
    "test:integration": "tsx tests/integration/**/*.test.ts",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:perf:light": "k6 run tests/k6/api-performance-test.js",
    "test:load": "k6 run tests/k6/newsletter-load-test.js",
    "test:all": "npm run test:unit && npm run test:integration && npm run test:e2e"
  }
}
```

---

**Document créé le** : 28 Janvier 2026
**Version** : 1.0
**Statut** : Prêt pour exécution
