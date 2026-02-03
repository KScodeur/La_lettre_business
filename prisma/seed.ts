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

const offsetHours = (hours: number): Date => {
  const d = new Date(NOW);
  d.setHours(d.getHours() + hours);
  return d;
};

const dailyClicks = () => Array.from({ length: 30 }, () => Math.floor(Math.random() * 40));

// =====================================================
// PAYS SUPPORTÉS
// =====================================================
const COUNTRIES = {
  FR: { name: "France", departments: ["75", "13", "69", "33", "31", "06", "44", "59", "67", "All"] },
  BE: { name: "Belgique", departments: ["BRU", "ANV", "WBR", "LIE", "LUX", "WHT", "All"] },
  CH: { name: "Suisse", departments: ["ZH", "GE", "VD", "BE", "VS", "All"] },
  CA: { name: "Canada", departments: ["QC", "ON", "BC", "AB", "All"] },
  LU: { name: "Luxembourg", departments: ["LUX", "All"] },
};

// =====================================================
// UTILISATEURS PAR PAYS
// =====================================================
const getUsersByCountry = () => {
  const users = [];

  // Admin global
  users.push({
    email: "admin@llb-test.com",
    name: "Admin Global",
    companyName: "LLB Platform",
    role: UserRole.ADMIN,
    credits: 1000,
  });

  // France - 10 clients
  const frClients = [
    { email: "client.fr.1@test.com", name: "Jean Dupont", companyName: "Boulangerie Paris", credits: 50 },
    { email: "client.fr.2@test.com", name: "Marie Martin", companyName: "Mode Marseille", credits: 40 },
    { email: "client.fr.3@test.com", name: "Pierre Bernard", companyName: "Auto Lyon", credits: 60 },
    { email: "client.fr.4@test.com", name: "Sophie Petit", companyName: "Restaurant Bordeaux", credits: 35 },
    { email: "client.fr.5@test.com", name: "Lucas Dubois", companyName: "Sport Toulouse", credits: 45 },
    { email: "client.fr.6@test.com", name: "Emma Leroy", companyName: "Santé Nice", credits: 55 },
    { email: "client.fr.7@test.com", name: "Thomas Moreau", companyName: "Tech Nantes", credits: 70 },
    { email: "client.fr.8@test.com", name: "Chloe Richard", companyName: "Commerce Lille", credits: 30 },
    { email: "client.fr.9@test.com", name: "Hugo Simon", companyName: "Services Strasbourg", credits: 25 },
    { email: "client.fr.10@test.com", name: "Camille Michel", companyName: "Art Rennes", credits: 40 },
  ];

  // Belgique - 5 clients
  const beClients = [
    { email: "client.be.1@test.com", name: "Jan Peeters", companyName: "Handel Bruxelles", credits: 45 },
    { email: "client.be.2@test.com", name: "Eva Janssen", companyName: "Mode Anvers", credits: 35 },
    { email: "client.be.3@test.com", name: "Luc Willems", companyName: "Tech Liège", credits: 55 },
    { email: "client.be.4@test.com", name: "Emma De Smet", companyName: "Santé Gand", credits: 40 },
    { email: "client.be.5@test.com", name: "Tom Jacobs", companyName: "Restaurant Namur", credits: 30 },
  ];

  // Suisse - 4 clients
  const chClients = [
    { email: "client.ch.1@test.com", name: "Hans Muller", companyName: "Banque Zurich", credits: 60 },
    { email: "client.ch.2@test.com", name: "Sarah Fischer", companyName: "Mode Genève", credits: 50 },
    { email: "client.ch.3@test.com", name: "Klaus Weber", companyName: "Tech Lausanne", credits: 45 },
    { email: "client.ch.4@test.com", name: "Laura Baumann", companyName: "Art Berne", credits: 35 },
  ];

  // Canada - 5 clients
  const caClients = [
    { email: "client.ca.1@test.com", name: "John Smith", companyName: "Tech Montreal", credits: 55 },
    { email: "client.ca.2@test.com", name: "Emily Johnson", companyName: "Mode Toronto", credits: 45 },
    { email: "client.ca.3@test.com", name: "Michael Brown", companyName: "Restaurant Vancouver", credits: 40 },
    { email: "client.ca.4@test.com", name: "Sophie Tremblay", companyName: "Commerce Quebec", credits: 50 },
    { email: "client.ca.5@test.com", name: "David Lavoie", companyName: "Santé Calgary", credits: 35 },
  ];

  // Luxembourg - 2 clients
  const luClients = [
    { email: "client.lu.1@test.com", name: "Claude Weber", companyName: "Finance Luxembourg", credits: 65 },
    { email: "client.lu.2@test.com", name: "Isabelle Schmit", companyName: "Art Luxembourg", credits: 40 },
  ];

  return [...users, ...frClients, ...beClients, ...chClients, ...caClients, ...luClients];
};

// =====================================================
// ANNONCES PAR PAYS ET DÉPARTEMENTS
// =====================================================
const getAdsData = () => {
  const ads = [];

  // ==================== FRANCE ====================
  // Paris 75 - Diverses dates
  ads.push(
    {
      title: "Campagne soins premium Paris - Active",
      body: "Découvrez la clinique qui prend soin de vos équipes au cœur de Paris.",
      department: "75",
      sector: "Santé",
      country: "FR",
      price: 750,
      ctaText: "Réserver une démo",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-15),
      endDate: offsetDate(15),
      imageUrl: "/uploads/ads/clinic-paris.jpg",
      targetUrl: "https://clinic-paris.demo",
      ownerEmail: "client.fr.1@test.com",
    },
    {
      title: "Vente privée mode Paris - Futur",
      body: "Vente privée exclusive fashion week Paris.",
      department: "75",
      sector: "Mode",
      country: "FR",
      price: 500,
      ctaText: "Accéder à la vente",
      isPremium: true,
      status: AdStatus.SCHEDULED,
      startDate: offsetDate(3),
      endDate: offsetDate(17),
      imageUrl: "/uploads/ads/paris-fashion.jpg",
      targetUrl: "https://fashion-paris.demo",
      ownerEmail: "client.fr.2@test.com",
    },
    {
      title: "Restaurant gastronomique Paris - Passé",
      body: "Expérience culinaire unique terminée.",
      department: "75",
      sector: "Restauration",
      country: "FR",
      price: 300,
      ctaText: "Voir le menu",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-30),
      endDate: offsetDate(-5),
      imageUrl: "/uploads/ads/resto-paris.jpg",
      targetUrl: "https://resto-paris.demo",
      ownerEmail: "client.fr.4@test.com",
    }
  );

  // Marseille 13
  ads.push(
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
      startDate: offsetDate(-10),
      endDate: offsetDate(20),
      imageUrl: "/uploads/ads/marseille-marketing.jpg",
      targetUrl: "https://marseille-marketing.demo",
      ownerEmail: "client.fr.2@test.com",
    },
    {
      title: "Location voitures Marseille",
      body: "Louez un véhicule pour explorer la Provence.",
      department: "13",
      sector: "Services",
      country: "FR",
      price: 180,
      ctaText: "Réserver",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-7),
      endDate: offsetDate(14),
      imageUrl: "/uploads/ads/marseille-rental.jpg",
      targetUrl: "https://marseille-rental.demo",
      ownerEmail: "client.fr.6@test.com",
    }
  );

  // Lyon 69
  ads.push(
    {
      title: "Formation professionnelle Lyon - Active",
      body: "Formations certifiantes en informatique et management.",
      department: "69",
      sector: "Formation",
      country: "FR",
      price: 350,
      ctaText: "S'inscrire",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-20),
      endDate: offsetDate(25),
      imageUrl: "/uploads/ads/lyon-training.jpg",
      targetUrl: "https://lyon-training.demo",
      ownerEmail: "client.fr.3@test.com",
    },
    {
      title: "Logistique Lyon - Passé",
      body: "Offre courte sur Lyon uniquement.",
      department: "69",
      sector: "Logistique",
      country: "FR",
      price: 180,
      ctaText: "Obtenir un devis",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-25),
      endDate: offsetDate(-2),
      imageUrl: "/uploads/ads/lyon-logistics.jpg",
      targetUrl: "https://lyon-logistics.demo",
      ownerEmail: "client.fr.3@test.com",
    }
  );

  // Bordeaux 33
  ads.push(
    {
      title: "Vins bordelais - Offre limitée",
      body: "Découvrez nos vins d'exception directement du producteur.",
      department: "33",
      sector: "Alimentation",
      country: "FR",
      price: 280,
      ctaText: "Commander",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-5),
      endDate: offsetDate(12),
      imageUrl: "/uploads/ads/bordeaux-wine.jpg",
      targetUrl: "https://bordeaux-wine.demo",
      ownerEmail: "client.fr.4@test.com",
    }
  );

  // Toulouse 31
  ads.push(
    {
      title: "Centre sportif Toulouse - Abonnement",
      body: "Rejoignez notre club de fitness avec piscines et tennis.",
      department: "31",
      sector: "Sport",
      country: "FR",
      price: 199,
      ctaText: "S'abonner",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-12),
      endDate: offsetDate(30),
      imageUrl: "/uploads/ads/toulouse-sport.jpg",
      targetUrl: "https://toulouse-sport.demo",
      ownerEmail: "client.fr.5@test.com",
    }
  );

  // Nice 06
  ads.push(
    {
      title: "Hotel Nice - Prom été",
      body: "Profitez de notre prom été sur la Côte d'Azur.",
      department: "06",
      sector: "Hôtellerie",
      country: "FR",
      price: 450,
      ctaText: "Réserver",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-8),
      endDate: offsetDate(22),
      imageUrl: "/uploads/ads/nice-hotel.jpg",
      targetUrl: "https://nice-hotel.demo",
      ownerEmail: "client.fr.6@test.com",
    }
  );

  // Nantes 44
  ads.push(
    {
      title: "Startup Nantes - Recrutement",
      body: "Rejoignez notre équipe innovante en pleine croissance.",
      department: "44",
      sector: "Tech",
      country: "FR",
      price: 0,
      ctaText: "Postuler",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-6),
      endDate: offsetDate(28),
      imageUrl: "/uploads/ads/nantes-startup.jpg",
      targetUrl: "https://nantes-startup.demo",
      ownerEmail: "client.fr.7@test.com",
    }
  );

  // Lille 59
  ads.push(
    {
      title: "E-commerce Lille - Soldes",
      body: "Soldes hiver jusqu'à -70% sur toute la boutique.",
      department: "59",
      sector: "Commerce",
      country: "FR",
      price: 220,
      ctaText: "Acheter",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-3),
      endDate: offsetDate(18),
      imageUrl: "/uploads/ads/lille-ecommerce.jpg",
      targetUrl: "https://lille-ecommerce.demo",
      ownerEmail: "client.fr.8@test.com",
    }
  );

  // Strasbourg 67
  ads.push(
    {
      title: "Marché de Noël Strasbourg - Réservé",
      body: "Réservez votre chalet pour le marché de Noël 2024.",
      department: "67",
      sector: "Événementiel",
      country: "FR",
      price: 600,
      ctaText: "Réserver",
      isPremium: true,
      status: AdStatus.SCHEDULED,
      startDate: offsetDate(30),
      endDate: offsetDate(45),
      imageUrl: "/uploads/ads/strasbourg-xmas.jpg",
      targetUrl: "https://strasbourg-xmas.demo",
      ownerEmail: "client.fr.9@test.com",
    }
  );

  // National All
  ads.push(
    {
      title: "Offre nationale multi-villes - Active",
      body: "Visibilité France entière pour les entreprises en croissance.",
      department: "All",
      sector: "Services",
      country: "FR",
      price: 1200,
      ctaText: "Voir les options",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-25),
      endDate: offsetDate(60),
      imageUrl: "/uploads/ads/national-fr.jpg",
      targetUrl: "https://national-fr.demo",
      ownerEmail: "client.fr.10@test.com",
    },
    {
      title: "Formation en ligne - France entière",
      body: "Cours en ligne accessibles partout en France.",
      department: "All",
      sector: "Formation",
      country: "FR",
      price: 150,
      ctaText: "Commencer",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-45),
      endDate: offsetDate(90),
      imageUrl: "/uploads/ads/online-training-fr.jpg",
      targetUrl: "https://online-training-fr.demo",
      ownerEmail: "client.fr.7@test.com",
    }
  );

  // ==================== BELGIQUE ====================
  // Bruxelles BRU
  ads.push(
    {
      title: "Restaurant Bruxelles - Spécialités",
      body: "Cuisine belge authentique au cœur de Bruxelles.",
      department: "BRU",
      sector: "Restauration",
      country: "BE",
      price: 280,
      ctaText: "Réserver",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-10),
      endDate: offsetDate(20),
      imageUrl: "/uploads/ads/brussels-resto.jpg",
      targetUrl: "https://brussels-resto.demo",
      ownerEmail: "client.be.1@test.com",
    },
    {
      title: "Consulting Bruxelles",
      body: "Conseil en stratégie d'entreprise pour PME.",
      department: "BRU",
      sector: "Services",
      country: "BE",
      price: 450,
      ctaText: "Nous contacter",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-15),
      endDate: offsetDate(35),
      imageUrl: "/uploads/ads/brussels-consulting.jpg",
      targetUrl: "https://brussels-consulting.demo",
      ownerEmail: "client.be.1@test.com",
    }
  );

  // Anvers ANV
  ads.push(
    {
      title: "Mode Anvers - Collection Printemps",
      body: "Nouvelle collection de mode tendance à Anvers.",
      department: "ANV",
      sector: "Mode",
      country: "BE",
      price: 320,
      ctaText: "Découvrir",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-5),
      endDate: offsetDate(25),
      imageUrl: "/uploads/ads/antwerp-fashion.jpg",
      targetUrl: "https://antwerp-fashion.demo",
      ownerEmail: "client.be.2@test.com",
    }
  );

  // National BE
  ads.push(
    {
      title: "Livraison nationale Belgique",
      body: "Service de livraison rapide partout en Belgique.",
      department: "All",
      sector: "Logistique",
      country: "BE",
      price: 180,
      ctaText: "Commander",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-20),
      endDate: offsetDate(50),
      imageUrl: "/uploads/ads/national-be.jpg",
      targetUrl: "https://national-be.demo",
      ownerEmail: "client.be.3@test.com",
    }
  );

  // ==================== SUISSE ====================
  // Zurich ZH
  ads.push(
    {
      title: "Banque Zurich - Gestion fortune",
      body: "Gestion privée de patrimoine pour clients exigeants.",
      department: "ZH",
      sector: "Finance",
      country: "CH",
      price: 800,
      ctaText: "Prendre RDV",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-30),
      endDate: offsetDate(90),
      imageUrl: "/uploads/ads/zurich-bank.jpg",
      targetUrl: "https://zurich-bank.demo",
      ownerEmail: "client.ch.1@test.com",
    }
  );

  // Genève GE
  ads.push(
    {
      title: "Montres Genève - Luxe",
      body: "Montres suisses de prestige au cœur de Genève.",
      department: "GE",
      sector: "Luxe",
      country: "CH",
      price: 1500,
      ctaText: "Découvrir",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-12),
      endDate: offsetDate(45),
      imageUrl: "/uploads/ads/geneva-watches.jpg",
      targetUrl: "https://geneva-watches.demo",
      ownerEmail: "client.ch.2@test.com",
    }
  );

  // National CH
  ads.push(
    {
      title: "Assurance Suisse - Protection",
      body: "Assurances tous risques pour particuliers et entreprises.",
      department: "All",
      sector: "Finance",
      country: "CH",
      price: 350,
      ctaText: "Devis gratuit",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-40),
      endDate: offsetDate(80),
      imageUrl: "/uploads/ads/national-ch.jpg",
      targetUrl: "https://national-ch.demo",
      ownerEmail: "client.ch.3@test.com",
    }
  );

  // ==================== CANADA ====================
  // Quebec QC
  ads.push(
    {
      title: "Tourisme Quebec - Été",
      body: "Découvrez les merveilles du Québec cet été.",
      department: "QC",
      sector: "Tourisme",
      country: "CA",
      price: 250,
      ctaText: "Explorer",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-8),
      endDate: offsetDate(30),
      imageUrl: "/uploads/ads/quebec-tourism.jpg",
      targetUrl: "https://quebec-tourism.demo",
      ownerEmail: "client.ca.2@test.com",
    }
  );

  // Ontario ON
  ads.push(
    {
      title: "Tech Toronto - Recrutement",
      body: "Rejoignez les meilleures startups de Toronto.",
      department: "ON",
      sector: "Tech",
      country: "CA",
      price: 0,
      ctaText: "Postuler",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-18),
      endDate: offsetDate(40),
      imageUrl: "/uploads/ads/toronto-tech.jpg",
      targetUrl: "https://toronto-tech.demo",
      ownerEmail: "client.ca.1@test.com",
    }
  );

  // National CA
  ads.push(
    {
      title: "E-commerce Canada - Livraison gratuite",
      body: "Livraison gratuite partout au Canada sur tous les ordres.",
      department: "All",
      sector: "Commerce",
      country: "CA",
      price: 280,
      ctaText: "Acheter",
      isPremium: false,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-22),
      endDate: offsetDate(60),
      imageUrl: "/uploads/ads/national-ca.jpg",
      targetUrl: "https://national-ca.demo",
      ownerEmail: "client.ca.4@test.com",
    }
  );

  // ==================== LUXEMBOURG ====================
  ads.push(
    {
      title: "Finance Luxembourg - Investissement",
      body: "Opportunités d'investissement au cœur de l'Europe.",
      department: "LUX",
      sector: "Finance",
      country: "LU",
      price: 600,
      ctaText: "En savoir plus",
      isPremium: true,
      status: AdStatus.PUBLISHED,
      startDate: offsetDate(-35),
      endDate: offsetDate(70),
      imageUrl: "/uploads/ads/luxembourg-finance.jpg",
      targetUrl: "https://luxembourg-finance.demo",
      ownerEmail: "client.lu.1@test.com",
    }
  );

  return ads;
};

// =====================================================
// ABONNÉS PAR PAYS ET DÉPARTEMENTS
// =====================================================
const getSubscribersData = () => {
  const subs = [];

  // France - 20 abonnés
  const frDepts = ["75", "13", "69", "33", "31", "06", "44", "59", "67", "All"];
  for (let i = 0; i < 20; i++) {
    subs.push({
      email: `subscriber.fr.${i + 1}@test.com`,
      country: "FR",
      department: frDepts[i % frDepts.length],
    });
  }

  // Belgique - 8 abonnés
  const beDepts = ["BRU", "ANV", "WBR", "LIE", "All"];
  for (let i = 0; i < 8; i++) {
    subs.push({
      email: `subscriber.be.${i + 1}@test.com`,
      country: "BE",
      department: beDepts[i % beDepts.length],
    });
  }

  // Suisse - 6 abonnés
  const chDepts = ["ZH", "GE", "VD", "All"];
  for (let i = 0; i < 6; i++) {
    subs.push({
      email: `subscriber.ch.${i + 1}@test.com`,
      country: "CH",
      department: chDepts[i % chDepts.length],
    });
  }

  // Canada - 7 abonnés
  const caDepts = ["QC", "ON", "BC", "All"];
  for (let i = 0; i < 7; i++) {
    subs.push({
      email: `subscriber.ca.${i + 1}@test.com`,
      country: "CA",
      department: caDepts[i % caDepts.length],
    });
  }

  // Luxembourg - 3 abonnés
  for (let i = 0; i < 3; i++) {
    subs.push({
      email: `subscriber.lu.${i + 1}@test.com`,
      country: "LU",
      department: i === 2 ? "All" : "LUX",
    });
  }

  return subs;
};

// =====================================================
// CONFIGS NEWSLETTER PAR PAYS
// =====================================================
const getNewsletterConfigs = () => {
  return [
    {
      id: "seed-config-fr-weekly",
      country: "FR",
      frequency: "weekly",
      day: "Monday",
      time: "09:00",
      timezone: "Europe/Paris",
      active: true,
    },
    {
      id: "seed-config-be-weekly",
      country: "BE",
      frequency: "weekly",
      day: "Tuesday",
      time: "10:00",
      timezone: "Europe/Brussels",
      active: true,
    },
    {
      id: "seed-config-ch-weekly",
      country: "CH",
      frequency: "weekly",
      day: "Wednesday",
      time: "09:00",
      timezone: "Europe/Zurich",
      active: true,
    },
    {
      id: "seed-config-ca-weekly",
      country: "CA",
      frequency: "weekly",
      day: "Thursday",
      time: "09:00",
      timezone: "America/Toronto",
      active: true,
    },
    {
      id: "seed-config-lu-monthly",
      country: "LU",
      frequency: "monthly",
      day: "1st Friday",
      time: "10:00",
      timezone: "Europe/Luxembourg",
      active: true,
    },
  ];
};

// =====================================================
// OFFRES AFFILIÉES
// =====================================================
const getAffiliateOffers = () => {
  return [
    // France
    {
      title: "VPN France - Offre exclusive",
      body: "Protégez votre vie privée en ligne avec notre VPN français.",
      ctaText: "Profiter de l'offre",
      targetUrl: "https://vpn-fr.demo",
      imageUrl: "/uploads/affiliates/vpn-fr.jpg",
      departments: ["All"],
      countries: ["FR"],
      active: true,
      priority: 10,
    },
    {
      title: "Formation en ligne France",
      body: "Plus de 100 cours disponibles en français.",
      ctaText: "Commencer",
      targetUrl: "https://formation-fr.demo",
      imageUrl: "/uploads/affiliates/formation-fr.jpg",
      departments: ["75", "13", "69", "All"],
      countries: ["FR"],
      active: true,
      priority: 8,
    },
    // Belgique
    {
      title: "E-commerce Belgique - Promo",
      body: "Livraison gratuite partout en Belgique.",
      ctaText: "Acheter",
      targetUrl: "https://ecom-be.demo",
      imageUrl: "/uploads/affiliates/ecom-be.jpg",
      departments: ["All"],
      countries: ["BE"],
      active: true,
      priority: 9,
    },
    // Suisse
    {
      title: "Banque Suisse - Compte Premium",
      body: "Ouvrez un compte premium avec avantages exclusifs.",
      ctaText: "Ouvrir un compte",
      targetUrl: "https://bank-ch.demo",
      imageUrl: "/uploads/affiliates/bank-ch.jpg",
      departments: ["ZH", "GE", "All"],
      countries: ["CH"],
      active: true,
      priority: 9,
    },
    // International
    {
      title: "Logiciel International - SaaS",
      body: "Solution SaaS multi-pays avec support 24/7.",
      ctaText: "Essai gratuit",
      targetUrl: "https://saas-intl.demo",
      imageUrl: "/uploads/affiliates/saas-intl.jpg",
      departments: ["All"],
      countries: ["All"],
      active: true,
      priority: 7,
    },
  ];
};

// =====================================================
// MAIN SEED FUNCTIONS
// =====================================================
const ensureAdminUser = async () => {
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin123!";
  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.user.upsert({
    where: { email: "admin@llb-test.com" },
    update: {
      name: "Admin Global",
      credits: 1000,
    },
    create: {
      email: "admin@llb-test.com",
      name: "Admin Global",
      passwordHash,
      role: UserRole.ADMIN,
      credits: 1000,
    },
  });
};

const ensureUsers = async () => {
  const password = process.env.SEED_CLIENT_PASSWORD || "Client123!";
  const passwordHash = await bcrypt.hash(password, 10);

  const usersData = getUsersByCountry();
  const created = [];

  for (const userData of usersData) {
    const record = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        name: userData.name,
        companyName: userData.companyName,
        credits: userData.credits,
      },
      create: {
        email: userData.email,
        name: userData.name,
        companyName: userData.companyName,
        passwordHash,
        role: UserRole.ADVERTISER,
        credits: userData.credits,
      },
    });
    created.push(record);
    console.log(`  ✅ User created: ${record.name} (${record.email}) - ${record.credits} credits`);
  }

  return created;
};

const ensurePacksAndPromos = async () => {
  const packs = [
    {
      name: "Pack Découverte",
      description: "Pour tester une annonce ponctuelle.",
      price: 49,
      credits: 1,
      isPopular: false,
      features: ["1 crédit", "Ciblage département", "Rédaction IA Standard"],
    },
    {
      name: "Pack Business",
      description: "Idéal pour les entreprises en croissance.",
      price: 199,
      credits: 5,
      isPopular: true,
      features: ["5 crédits", "Analytics avancées", "Support prioritaire", "Multi-pays"],
    },
    {
      name: "Pack Enterprise",
      description: "Volume élevé avec gestion de compte.",
      price: 499,
      credits: 15,
      isPopular: false,
      features: ["15 crédits", "Account manager dédié", "API Access", "White label"],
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
    console.log(`  ✅ Pack created: ${pack.name} (${pack.credits} credits)`);
  }

  const promos = [
    {
      code: "BIENVENUE20",
      type: PromoType.PERCENT,
      value: 20,
      maxUses: 100,
      active: true,
    },
    {
      code: "SUMMER2024",
      type: PromoType.FIXED,
      value: 10,
      maxUses: 50,
      active: true,
    },
    {
      code: "STARTUPBONUS",
      type: PromoType.CREDIT_BONUS,
      value: 5,
      maxUses: 25,
      active: true,
    },
  ];

  for (const promo of promos) {
    await prisma.promoCode.upsert({
      where: { code: promo.code },
      update: {
        value: promo.value,
        maxUses: promo.maxUses,
        active: promo.active,
      },
      create: promo,
    });
    console.log(`  ✅ Promo created: ${promo.code}`);
  }
};

const ensureAds = async (users: any[]) => {
  const adsData = getAdsData();
  const created = [];

  for (const ad of adsData) {
    const user = users.find((u) => u.email === ad.ownerEmail);
    if (!user) {
      console.log(`  ⚠️  User not found for ad: ${ad.title}`);
      continue;
    }

    const createdAd = await prisma.ad.create({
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

    created.push(createdAd);
    console.log(
      `  ✅ Ad created: [${ad.country}][${ad.department}] ${createdAd.title.substring(0, 40)}... (${ad.status})`
    );
  }

  return created;
};

const ensureSubscribers = async () => {
  const subsData = getSubscribersData();
  const created = [];

  for (const sub of subsData) {
    const record = await prisma.subscriber.upsert({
      where: { email: sub.email },
      update: {
        department: sub.department,
        updatedAt: NOW,
      },
      create: {
        email: sub.email,
        status: SubscriberStatus.ACTIVE,
        unsubscribeToken: `${sub.country}-${sub.department}-${Date.now()}`,
        country: sub.country,
        department: sub.department,
        consentAt: NOW,
        subscribedAt: offsetDate(-30),
      },
    });
    created.push(record);
  }

  console.log(`  ✅ Subscribers created: ${created.length}`);
  return created;
};

const ensureNewsletterConfigs = async () => {
  const configsData = getNewsletterConfigs();
  const created = [];

  for (const config of configsData) {
    const record = await prisma.newsletterConfig.upsert({
      where: { id: config.id },
      update: {
        frequency: config.frequency,
        day: config.day,
        time: config.time,
        timezone: config.timezone,
        active: config.active,
      },
      create: config,
    });
    created.push(record);
    console.log(`  ✅ Newsletter config: ${record.country} (${record.frequency})`);
  }

  return created;
};

const ensureNewsletterJobs = async (configs: any[], ads: any[]) => {
  const jobs = [];

  // Job France - 75 (Paris) - Passé
  const frConfig = configs.find((c) => c.country === "FR");
  if (frConfig) {
    const ads75 = ads.filter((a) => a.country === "FR" && (a.department === "75" || a.department === "All"));
    const jobFR75 = await prisma.newsletterJob.upsert({
      where: { id: "seed-job-fr-75" },
      update: {
        status: "COMPLETED",
        sentAt: offsetDate(-7),
        htmlGeneratedAt: offsetDate(-7),
      },
      create: {
        id: "seed-job-fr-75",
        configId: frConfig.id,
        country: "FR",
        departmentCode: "75",
        scheduledAt: offsetDate(-7),
        sentAt: offsetDate(-7),
        status: "COMPLETED",
        generatedHtml: "<html><body><h1>Newsletter FR 75 (COMPLETED)</h1></body></html>",
        htmlGeneratedAt: offsetDate(-7),
        items: {
          create: ads75.slice(0, 3).map((ad, index) => ({
            adId: ad.id,
            type: NewsletterItemType.CLIENT,
            position: index,
          })),
        },
      },
    });
    jobs.push(jobFR75);
    console.log(`  ✅ Job created: FR-75 (COMPLETED)`);
  }

  // Job France - National - Futur
  if (frConfig) {
    const adsAll = ads.filter((a) => a.country === "FR" && a.department === "All");
    const jobFRAll = await prisma.newsletterJob.upsert({
      where: { id: "seed-job-fr-all" },
      update: {
        status: "PENDING",
        scheduledAt: offsetDate(7),
      },
      create: {
        id: "seed-job-fr-all",
        configId: frConfig.id,
        country: "FR",
        departmentCode: null,
        scheduledAt: offsetDate(7),
        status: "PENDING",
        items: {
          create: adsAll.slice(0, 5).map((ad, index) => ({
            adId: ad.id,
            type: NewsletterItemType.CLIENT,
            position: index,
          })),
        },
      },
    });
    jobs.push(jobFRAll);
    console.log(`  ✅ Job created: FR-All (PENDING, ${offsetDate(7).toISOString().split("T")[0]})`);
  }

  // Job Belgique - BRU - Futur
  const beConfig = configs.find((c) => c.country === "BE");
  if (beConfig) {
    const adsBE = ads.filter((a) => a.country === "BE");
    const jobBE = await prisma.newsletterJob.upsert({
      where: { id: "seed-job-be-bru" },
      update: {
        status: "PENDING",
        scheduledAt: offsetDate(5),
      },
      create: {
        id: "seed-job-be-bru",
        configId: beConfig.id,
        country: "BE",
        departmentCode: "BRU",
        scheduledAt: offsetDate(5),
        status: "PENDING",
        items: {
          create: adsBE.slice(0, 3).map((ad, index) => ({
            adId: ad.id,
            type: NewsletterItemType.CLIENT,
            position: index,
          })),
        },
      },
    });
    jobs.push(jobBE);
    console.log(`  ✅ Job created: BE-BRU (PENDING, ${offsetDate(5).toISOString().split("T")[0]})`);
  }

  // Job Suisse - Futur
  const chConfig = configs.find((c) => c.country === "CH");
  if (chConfig) {
    const adsCH = ads.filter((a) => a.country === "CH");
    const jobCH = await prisma.newsletterJob.upsert({
      where: { id: "seed-job-ch-all" },
      update: {
        status: "PENDING",
        scheduledAt: offsetDate(10),
      },
      create: {
        id: "seed-job-ch-all",
        configId: chConfig.id,
        country: "CH",
        departmentCode: null,
        scheduledAt: offsetDate(10),
        status: "PENDING",
        items: {
          create: adsCH.map((ad, index) => ({
            adId: ad.id,
            type: NewsletterItemType.CLIENT,
            position: index,
          })),
        },
      },
    });
    jobs.push(jobCH);
    console.log(`  ✅ Job created: CH-All (PENDING, ${offsetDate(10).toISOString().split("T")[0]})`);
  }

  return jobs;
};

const ensureAffiliateOffers = async () => {
  const offersData = getAffiliateOffers();
  const created = [];

  for (const offer of offersData) {
    const record = await prisma.affiliateOffer.upsert({
      where: { title: offer.title },
      update: {
        body: offer.body,
        targetUrl: offer.targetUrl,
        active: offer.active,
        priority: offer.priority,
      },
      create: offer,
    });
    created.push(record);
    console.log(`  ✅ Affiliate: ${record.title} [${record.countries.join(",")}]`);
  }

  return created;
};

// =====================================================
// MAIN FUNCTION
// =====================================================
const main = async () => {
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║  🌱 SEED COMPLET - MULTI-PAYS & MULTI-ANNONCES              ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  // Nettoyer uniquement si demandé
  if (process.env.SEED_CLEAN === "true") {
    console.log("🧹 Cleaning database...");
    await prisma.newsletterItem.deleteMany();
    await prisma.newsletterJob.deleteMany();
    await prisma.newsletterConfig.deleteMany();
    await prisma.affiliateOffer.deleteMany();
    await prisma.ad.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.passwordResetToken.deleteMany();
    await prisma.subscriber.deleteMany();
    await prisma.user.deleteMany();
    await prisma.packFeature.deleteMany();
    await prisma.pack.deleteMany();
    await prisma.promoCode.deleteMany();
    console.log("✅ Database cleaned\n");
  }

  // Admin
  console.log("👤 Creating admin user...");
  await ensureAdminUser();
  console.log();

  // Users
  console.log("👥 Creating users...");
  const users = await ensureUsers();
  console.log(`✅ Total users: ${users.length}\n`);

  // Packs & Promos
  console.log("📦 Creating packs & promos...");
  await ensurePacksAndPromos();
  console.log();

  // Ads
  console.log("📰 Creating ads...");
  const ads = await ensureAds(users);
  console.log(`✅ Total ads: ${ads.length}\n`);

  // Subscribers
  console.log("📧 Creating subscribers...");
  const subscribers = await ensureSubscribers();
  console.log();

  // Newsletter Configs
  console.log("⚙️  Creating newsletter configs...");
  const configs = await ensureNewsletterConfigs();
  console.log();

  // Newsletter Jobs
  console.log("📋 Creating newsletter jobs...");
  await ensureNewsletterJobs(configs, ads);
  console.log();

  // Affiliate Offers
  console.log("💼 Creating affiliate offers...");
  await ensureAffiliateOffers();
  console.log();

  // Summary
  console.log("══════════════════════════════════════════════════════════════");
  console.log("📊 SEED SUMMARY");
  console.log("══════════════════════════════════════════════════════════════");
  console.log(`👥 Users:       ${users.length} (1 admin + ${users.length - 1} clients)`);
  console.log(`📰 Ads:         ${ads.length} (multi-pays)`);
  console.log(`📧 Subscribers: ${subscribers.length} (multi-pays)`);
  console.log(`⚙️  Configs:     ${configs.length} (FR, BE, CH, CA, LU)`);
  console.log(`📋 Jobs:        4 (2 PENDING, 2 COMPLETED)`);
  console.log(`💼 Affiliates:  ${getAffiliateOffers().length}`);
  console.log(`📦 Packs:       3`);
  console.log(`🏷️  Promos:      3`);
  console.log("══════════════════════════════════════════════════════════════\n");

  console.log("🌍 COVERED COUNTRIES:");
  console.log("  • France (FR)     - 10 clients, 12 ads, 20 subscribers");
  console.log("  • Belgique (BE)   - 5 clients, 4 ads, 8 subscribers");
  console.log("  • Suisse (CH)     - 4 clients, 3 ads, 6 subscribers");
  console.log("  • Canada (CA)     - 5 clients, 3 ads, 7 subscribers");
  console.log("  • Luxembourg (LU) - 2 clients, 1 ad, 3 subscribers");
  console.log();

  console.log("🔐 TEST ACCOUNTS:");
  console.log("────────────────────────────────────────────────────────");
  console.log("Admin:    admin@llb-test.com / Admin123! (or SEED_ADMIN_PASSWORD)");
  console.log("Clients:  client.*.test.com / Client123! (or SEED_CLIENT_PASSWORD)");
  console.log("────────────────────────────────────────────────────────\n");

  console.log("✅ SEED COMPLETE - Ready to test newsletter workflow!\n");
};

main()
  .catch((error) => {
    console.error("❌ SEED ERROR:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
