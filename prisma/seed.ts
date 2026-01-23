import bcrypt from "bcryptjs";
import { PrismaClient, PromoType, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const main = async () => {
  const seedPassword = process.env.SEED_ADMIN_PASSWORD || "Admin123!";
  const passwordHash = await bcrypt.hash(seedPassword, 10);

  await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: {
      email: "admin@demo.com",
      name: "Admin User",
      passwordHash,
      role: UserRole.ADMIN,
      credits: 999,
    },
  });

  const clientPassword = process.env.SEED_CLIENT_PASSWORD || "Client123!";
  const clientPasswordHash = await bcrypt.hash(clientPassword, 10);

  await prisma.user.upsert({
    where: { email: "client@demo.com" },
    update: {},
    create: {
      email: "client@demo.com",
      name: "Client Demo",
      passwordHash: clientPasswordHash,
      role: UserRole.ADVERTISER,
      credits: 50,
    },
  });

  const packs = [
    {
      name: "À l'unité",
      description: "Pour un besoin ponctuel sans engagement.",
      price: 49,
      credits: 1,
      isPopular: false,
      features: ["1 Crédit d'annonce", "Ciblage 1 département", "Rédaction IA Standard"],
    },
    {
      name: "Pack Business",
      description: "Idéal pour une campagne trimestrielle.",
      price: 196,
      credits: 5,
      isPopular: true,
      features: ["5 Crédits d'annonce", "Ciblage Multi-dept", "Analytics Pro", "Support Prioritaire"],
    },
    {
      name: "Agence",
      description: "Volume élevé et gestion de compte.",
      price: 343,
      credits: 10,
      isPopular: false,
      features: ["10 Crédits d'annonce", "Account Manager dédié", "Accès API (Bêta)", "Rapports Marque Blanche"],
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
    where: { code: "WELCOME20" },
    update: {},
    create: {
      code: "WELCOME20",
      type: PromoType.PERCENT,
      value: 20,
      maxUses: 100,
      currentUses: 0,
      active: true,
    },
  });

  const newsletterConfigs = [
    { country: "France", frequency: "WEEKLY", day: "Lundi", time: "09:00", timezone: "Europe/Paris", active: true },
    { country: "Belgique", frequency: "WEEKLY", day: "Mardi", time: "10:00", timezone: "Europe/Brussels", active: true },
    { country: "Canada", frequency: "MONTHLY", day: "1er Lundi", time: "09:00", timezone: "America/Toronto", active: true },
  ];

  for (const config of newsletterConfigs) {
    await prisma.newsletterConfig.upsert({
      where: { country: config.country },
      update: config,
      create: config,
    });
  }
};

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
