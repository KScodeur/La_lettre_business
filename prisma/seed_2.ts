import bcrypt from "bcryptjs";
import {
  AdStatus,
  NewsletterItemType,
  PromoType,
  SubscriberStatus,
  UserRole,
} from "@prisma/client";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const NOW = new Date();

const offsetDate = (days: number): Date => {
  const d = new Date(NOW);
  d.setDate(d.getDate() + days);
  return d;
};

const dailyClicks = () => Array.from({ length: 30 }, () => Math.floor(Math.random() * 40));

const ensureAdminUser = async () => {
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin123!";
  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {
      name: "Admin User",
      credits: 999,
    },
    create: {
      email: "admin@demo.com",
      name: "Admin User",
      passwordHash,
      role: UserRole.ADMIN,
      credits: 999,
    },
  });
};

const ensureAdvertisers = async () => {
  const sharedPassword = process.env.SEED_CLIENT_PASSWORD || "Client123!";
  const passwordHash = await bcrypt.hash(sharedPassword, 10);

  const advertisers = [
    {
      email: "client1@demo.com",
      name: "Clinique du Centre",
      companyName: "Clinique du Centre",
      credits: 20,
    },
    {
      email: "client2@demo.com",
      name: "Agence Cote d'Azur",
      companyName: "Agence Cote d'Azur",
      credits: 15,
    },
  ];

  const created = [];
  for (const advertiser of advertisers) {
    const record = await prisma.user.upsert({
      where: { email: advertiser.email },
      update: {
        name: advertiser.name,
        companyName: advertiser.companyName,
        credits: advertiser.credits,
      },
      create: {
        email: advertiser.email,
        name: advertiser.name,
        companyName: advertiser.companyName,
        passwordHash,
        role: UserRole.ADVERTISER,
        credits: advertiser.credits,
      },
    });
    created.push(record);
  }

  return created;
};

const ensurePacksAndPromo = async () => {
  const packs = [
    {
      name: "À l'unité",
      description: "Pour tester une annonce ponctuelle.",
      price: 49,
      credits: 1,
      isPopular: false,
      features: ["1 crédit", "Ciblage département", "Rédaction IA Standard"],
    },
    {
      name: "Pack Premium Startups",
      description: "Regroupe plusieurs annonces pour jouer avec les jobs.",
      price: 199,
      credits: 5,
      isPopular: true,
      features: ["5 crédits", "Analytics avancées", "Support prioritaire"],
    },
  ];

  for (const pack of packs) {
    await prisma.pack.upsert({
      where: { name: pack.name },
      update: {
        description: pack.description,
        price: pack.price,
        credits: pack.credits,
        isPopular: pack.isPopular,
      },
      create: {
        name: pack.name,
        description: pack.description,
        price: pack.price,
        credits: pack.credits,
        isPopular: pack.isPopular,
        features: {
          create: pack.features.map((label) => ({ label })),
        },
      },
    });
  }

  await prisma.promoCode.upsert({
    where: { code: "SEEDLETTERS" },
    update: {
      value: 15,
      currentUses: 0,
      active: true,
    },
    create: {
      code: "SEEDLETTERS",
      type: PromoType.CREDIT_BONUS,
      value: 15,
      maxUses: 50,
      currentUses: 0,
      active: true,
    },
  });
};

const ensureAds = async (advertisers: { id: string; email: string }[]) => {
  const ads = [
    {
      title: "Campagne soins premium Paris",
      body: "Découvrez la clinique qui prend soin de vos équipes au cœur de Paris.",
      department: "75",
      sector: "Santé",
      country: "FR",
      price: 750,
      ctaText: "Réserver une démo",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-10),
      endDate: offsetDate(10),
      imageUrl: "/uploads/ads/clinic-paris.jpg",
      targetUrl: "https://clinique-demo.com/paris",
      userEmail: advertisers[0].email,
    },
    {
      title: "Agence communication Côte d'Azur",
      body: "Boostez vos ventes estivales avec notre équipe créative.",
      department: "13",
      sector: "Marketing",
      country: "FR",
      price: 420,
      ctaText: "Planifier une campagne",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-5),
      endDate: offsetDate(20),
      imageUrl: "/uploads/ads/cotedazur.jpg",
      targetUrl: "https://agence-cote-azur.fr",
      userEmail: advertisers[1].email,
    },
    {
      title: "Offre nationale multi-villes",
      body: "Visibilité France entière pour les entreprises en croissance.",
      department: "All",
      sector: "Growth",
      country: "FR",
      price: 320,
      ctaText: "Voir les options",
      isPremium: false,
      status: AdStatus.SCHEDULED,
      startDate: offsetDate(2),
      endDate: offsetDate(30),
      imageUrl: "/uploads/ads/national-campaign.jpg",
      targetUrl: "https://growth-demo.fr",
      userEmail: advertisers[0].email,
    },
    {
      title: "Test departement 69",
      body: "Offre courte sur Lyon uniquement (date passée pour vérifier l'historique).",
      department: "69",
      sector: "Logistique",
      country: "FR",
      price: 180,
      ctaText: "Obtenir un devis",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-20),
      endDate: offsetDate(-1),
      imageUrl: "/uploads/ads/lyon.jpg",
      targetUrl: "https://logistique-lyon.fr",
      userEmail: advertisers[1].email,
    },
  ];

  const createdAds = [];
  for (const ad of ads) {
    const user = advertisers.find((item) => item.email === ad.userEmail);
    if (!user) continue;

    const created = await prisma.ad.create({
      data: {
        title: ad.title,
        body: ad.body,
        department: ad.department,
        sector: ad.sector,
        price: ad.price,
        ctaText: ad.ctaText,
        isPremium: ad.isPremium,
        status: ad.status,
        startDate: ad.startDate,
        endDate: ad.endDate,
        imageUrl: ad.imageUrl,
        targetUrl: ad.targetUrl,
        country: ad.country,
        userId: user.id,
        dailyClicks: ad.status === AdStatus.SCHEDULED ? null : dailyClicks(),
      },
    });

    createdAds.push(created);
  }

  return createdAds;
};

const ensureSubscribers = async () => {
  const subscribers = [
    { email: "paris.subscriber@example.com", department: "75" },
    { email: "marseille.subscriber@example.com", department: "13" },
    { email: "lyon.subscriber@example.com", department: "69" },
  ];

  const created = [];
  for (const subscriber of subscribers) {
    const record = await prisma.subscriber.upsert({
      where: { email: subscriber.email },
      update: {
        department: subscriber.department,
        updatedAt: new Date(),
      },
      create: {
        email: subscriber.email,
        status: SubscriberStatus.ACTIVE,
        unsubscribeToken: `${subscriber.department}-token`,
        country: "FR",
        department: subscriber.department,
        consentAt: NOW,
        subscribedAt: offsetDate(-30),
      },
    });
    created.push(record);
  }

  return created;
};

const ensureNewsletterConfig = async () => {
  return prisma.newsletterConfig.upsert({
    where: { country: "FR" },
    update: {
      frequency: "weekly",
      day: "Monday",
      time: "09:00",
      timezone: "Europe/Paris",
      active: true,
    },
    create: {
      id: "seed-config-fr-weekly",
      country: "FR",
      frequency: "weekly",
      day: "Monday",
      time: "09:00",
      timezone: "Europe/Paris",
      active: true,
    },
  });
};

const ensureNewsletterTemplate = async () => {
  return prisma.newsletterTemplate.upsert({
    where: { slug: "seed-newsletter-template" },
    update: {
      name: "Seed Newsletter",
      isActive: true,
      html: `<html><body><h1>Newsletter Seed - {{job.config.country}}</h1>{{#each items}}<div><strong>{{this.title}}</strong><p>{{this.body}}</p><a href="{{this.link}}">{{this.cta}}</a></div>{{/each}}</body></html>`,
      version: 1,
    },
    create: {
      name: "Seed Newsletter",
      slug: "seed-newsletter-template",
      description: "Template utilisée par les seeds pour les tests.",
      html: `<html><body><h1>Newsletter Seed - {{job.config.country}}</h1>{{#each items}}<div><strong>{{this.title}}</strong><p>{{this.body}}</p><a href="{{this.link}}">{{this.cta}}</a></div>{{/each}}</body></html>`,
      isActive: true,
      version: 1,
    },
  });
};

const ensureAffiliateOffers = async () => {
  const offers = [
    {
      title: "Offre affiliation Paris",
      body: "Solution partenaire pour le 75.",
      targetUrl: "https://affiliate.paris",
      departments: ["75"],
      countries: ["FR"],
    },
    {
      title: "Offre affiliation nationale",
      body: "Offre backup pour tous les départements.",
      targetUrl: "https://affiliate.fr",
      departments: ["All"],
      countries: ["All"],
    },
  ];

  const created = [];
  for (const offer of offers) {
    const record = await prisma.affiliateOffer.upsert({
      where: { title: offer.title },
      update: {
        body: offer.body,
        targetUrl: offer.targetUrl,
        departments: offer.departments,
        countries: offer.countries,
        active: true,
        rotationEnabled: true,
      },
      create: {
        title: offer.title,
        body: offer.body,
        ctaText: "En savoir plus",
        targetUrl: offer.targetUrl,
        departments: offer.departments,
        countries: offer.countries,
        active: true,
        priority: 5,
        rotationEnabled: true,
      },
    });
    created.push(record);
  }

  return created;
};

const ensureNewsletterJob = async (configId: string, department: string, adIds: string[]) => {
  return prisma.newsletterJob.upsert({
    where: { id: "seed-job-fr-75" },
    update: {
      status: "PENDING",
      scheduledAt: NOW,
      updatedAt: new Date(),
    },
    create: {
      id: "seed-job-fr-75",
      configId,
      country: "FR",
      departmentCode: department,
      scheduledAt: NOW,
      status: "PENDING",
      items: {
        create: adIds.slice(0, 2).map((adId, index) => ({
          adId,
          type: NewsletterItemType.CLIENT,
          position: index,
        })),
      },
    },
  });
};

const main = async () => {
  await ensureAdminUser();
  const advertisers = await ensureAdvertisers();
  await ensurePacksAndPromo();
  const ads = await ensureAds(advertisers);
  await ensureSubscribers();
  const config = await ensureNewsletterConfig();
  await ensureNewsletterTemplate();
  await ensureAffiliateOffers();
  await ensureNewsletterJob(
    config.id,
    "75",
    ads.filter((ad) => ad.department === "75" || ad.department === "All").map((ad) => ad.id),
  );
};

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
