import { prisma } from "../db/prisma.js";
import { createNewsletterQueue } from "../queues/newsletterQueue.js";
import { config } from "../config.js";
import { logger } from "../logger.js";

/**
 * Cron Job pour générer automatiquement les newsletters
 * Doit être exécuté toutes les heures pour vérifier les configs
 */
export const generatePendingNewsletters = async () => {
  try {
    logger.info("Checking for pending newsletter generation...");

    // Récupérer toutes les configurations actives
    const activeConfigs = await prisma.newsletterConfig.findMany({
      where: { active: true },
    });

    if (activeConfigs.length === 0) {
      logger.info("No active newsletter configurations found");
      return;
    }

    const now = new Date();

    for (const configItem of activeConfigs) {
      try {
        // Vérifier si un job existe déjà pour cette période
        const existingJob = await findExistingJob(configItem, now);

        if (existingJob) {
          logger.info(
            `Newsletter job already exists for ${configItem.country} - skipping`
          );
          continue;
        }

        // Créer le job et le remplir avec les items
        const job = await createNewsletterJob(configItem);

        if (job) {
          logger.info(
            `Created newsletter job ${job.id} for ${configItem.country}`
          );

          // Ajouter à la queue BullMQ pour envoi
          if (config.REDIS_URL) {
            const { queue } = createNewsletterQueue();
            await queue.add("send-newsletter", { jobId: job.id });
            await queue.close();
            logger.info(`Added job ${job.id} to queue`);
          } else {
            logger.warn(
              `REDIS_URL not configured - job created but not queued`
            );
          }
        }
      } catch (error) {
        logger.error(
          `Error processing newsletter config for ${configItem.country}: ${error}`
        );
      }
    }
  } catch (error) {
    logger.error(`Error in generatePendingNewsletters: ${error}`);
  }
};

/**
 * Vérifie si un job existe déjà pour cette période
 */
const findExistingJob = async (
  configItem: any,
  now: Date
): Promise<boolean> => {
  const { country, frequency, day, time } = configItem;

  // Calculer la date du dernier envoi prévu
  const lastScheduledDate = calculateLastScheduledDate(
    frequency,
    day,
    time,
    now
  );

  // Chercher un job déjà créé pour cette date
  const existingJob = await prisma.newsletterJob.findFirst({
    where: {
      configId: configItem.id,
      scheduledAt: {
        gte: lastScheduledDate.start,
        lte: lastScheduledDate.end,
      },
    },
  });

  return !!existingJob;
};

/**
 * Calcule la date du dernier envoi prévu selon la fréquence
 */
const calculateLastScheduledDate = (
  frequency: string,
  day: string,
  time: string,
  now: Date
): { start: Date; end: Date } => {
  const [hour, minute] = time.split(":").map(Number);
  const scheduledDate = new Date(now);

  // Ajuster l'heure
  scheduledDate.setHours(hour, minute, 0, 0);

  // Calculer la date selon la fréquence
  if (frequency === "weekly") {
    // Trouver le dernier jour spécifié
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const targetDay = days.indexOf(day);

    // Reculer jusqu'au jour cible
    const currentDay = scheduledDate.getDay();
    const daysToSubtract =
      currentDay >= targetDay
        ? currentDay - targetDay
        : 7 - (targetDay - currentDay);

    scheduledDate.setDate(scheduledDate.getDate() - daysToSubtract);

    // Si l'heure est passée, on a déjà créé le job pour aujourd'hui
    if (scheduledDate > now) {
      scheduledDate.setDate(scheduledDate.getDate() - 7);
    }
  } else if (frequency === "monthly") {
    // Le jour du mois (1-31)
    const targetDayOfMonth = parseInt(day);

    // Si le jour cible est après le jour actuel, prendre le mois précédent
    if (targetDayOfMonth > now.getDate()) {
      scheduledDate.setMonth(scheduledDate.getMonth() - 1);
    }

    scheduledDate.setDate(targetDayOfMonth);

    // Ajuster si le jour n'existe pas (ex: 31 février)
    if (scheduledDate.getDate() !== targetDayOfMonth) {
      scheduledDate.setDate(0); // Dernier jour du mois précédent
    }
  }

  // Créer une fenêtre de temps autour de la date prévue
  const start = new Date(scheduledDate);
  start.setHours(start.getHours() - 1);

  const end = new Date(scheduledDate);
  end.setHours(end.getHours() + 1);

  return { start, end };
};

/**
 * Crée un nouveau NewsletterJob et le remplit avec les items
 */
const createNewsletterJob = async (configItem: any) => {
  const { country, id: configId } = configItem;

  // Créer le job
  const job = await prisma.newsletterJob.create({
    data: {
      configId,
      scheduledAt: new Date(),
      status: "PENDING",
    },
  });

  // Récupérer tous les départements français
  const departments = Object.entries(FRENCH_DEPARTMENTS).map(
    ([code, name]) => ({ code, name })
  );

  // Pour chaque département, créer les items de newsletter
  for (const department of departments) {
    await fillNewsletterJob(job.id, country, department.code);
  }

  return job;
};

/**
 * Remplit un job avec les items (ads clients + affiliations)
 */
const fillNewsletterJob = async (
  jobId: string,
  country: string,
  departmentCode: string
) => {
  const maxSlots = 10;
  let position = 0;

  // 1. Récupérer les annonces clients premium en premier
  const premiumAds = await prisma.ad.findMany({
    where: {
      status: { in: ["PUBLISHED", "SCHEDULED"] },
      country,
      department: { contains: departmentCode },
      isPremium: true,
    },
    take: maxSlots,
    orderBy: { createdAt: "desc" },
  });

  for (const ad of premiumAds) {
    if (position >= maxSlots) break;
    await prisma.newsletterItem.create({
      data: {
        jobId,
        type: "CLIENT",
        adId: ad.id,
        position: position++,
      },
    });
  }

  // 2. Récupérer les annonces clients standards
  if (position < maxSlots) {
    const standardAds = await prisma.ad.findMany({
      where: {
        status: { in: ["PUBLISHED", "SCHEDULED"] },
        country,
        department: { contains: departmentCode },
        isPremium: false,
      },
      take: maxSlots - position,
      orderBy: { createdAt: "desc" },
    });

    for (const ad of standardAds) {
      if (position >= maxSlots) break;
      await prisma.newsletterItem.create({
        data: {
          jobId,
          type: "CLIENT",
          adId: ad.id,
          position: position++,
        },
      });
    }
  }

  // 3. Compléter avec les affiliations
  if (position < maxSlots) {
    const affiliates = await selectAffiliateOffers(
      country,
      departmentCode,
      maxSlots - position,
      false
    );

    for (const affiliate of affiliates) {
      if (position >= maxSlots) break;

      // Marquer l'affiliation comme servie
      await prisma.affiliateOffer.update({
        where: { id: affiliate.id },
        data: {
          servedCount: { increment: 1 },
          lastServedAt: new Date(),
        },
      });

      await prisma.newsletterItem.create({
        data: {
          jobId,
          type: "AFFILIATE",
          affiliateId: affiliate.id,
          position: position++,
        },
      });
    }
  }

  logger.info(
    `Filled newsletter job ${jobId} for ${departmentCode} with ${position} items`
  );
};

/**
 * Liste des départements français
 */
const FRENCH_DEPARTMENTS: Record<string, string> = {
  "01": "Ain",
  "02": "Aisne",
  "03": "Allier",
  "04": "Alpes-de-Haute-Provence",
  "05": "Hautes-Alpes",
  "06": "Alpes-Maritimes",
  "07": "Ardèche",
  "08": "Ardennes",
  "09": "Ariège",
  "10": "Aube",
  "11": "Aude",
  "12": "Aveyron",
  "13": "Bouches-du-Rhône",
  "14": "Calvados",
  "15": "Cantal",
  "16": "Charente",
  "17": "Charente-Maritime",
  "18": "Cher",
  "19": "Corrèze",
  "2A": "Corse-du-Sud",
  "2B": "Haute-Corse",
  "21": "Côte-d'Or",
  "22": "Côtes-d'Armor",
  "23": "Creuse",
  "24": "Dordogne",
  "25": "Doubs",
  "26": "Drôme",
  "27": "Eure",
  "28": "Eure-et-Loir",
  "29": "Finistère",
  "30": "Gard",
  "31": "Haute-Garonne",
  "32": "Gers",
  "33": "Gironde",
  "34": "Hérault",
  "35": "Ille-et-Vilaine",
  "36": "Indre",
  "37": "Indre-et-Loire",
  "38": "Isère",
  "39": "Jura",
  "40": "Landes",
  "41": "Loir-et-Cher",
  "42": "Loire",
  "43": "Haute-Loire",
  "44": "Loire-Atlantique",
  "45": "Loiret",
  "46": "Lot",
  "47": "Lot-et-Garonne",
  "48": "Lozère",
  "49": "Maine-et-Loire",
  "50": "Manche",
  "51": "Marne",
  "52": "Haute-Marne",
  "53": "Mayenne",
  "54": "Meurthe-et-Moselle",
  "55": "Meuse",
  "56": "Morbihan",
  "57": "Moselle",
  "58": "Nièvre",
  "59": "Nord",
  "60": "Oise",
  "61": "Orne",
  "62": "Pas-de-Calais",
  "63": "Puy-de-Dôme",
  "64": "Pyrénées-Atlantiques",
  "65": "Hautes-Pyrénées",
  "66": "Pyrénées-Orientales",
  "67": "Bas-Rhin",
  "68": "Haut-Rhin",
  "69": "Rhône",
  "70": "Haute-Saône",
  "71": "Saône-et-Loire",
  "72": "Sarthe",
  "73": "Savoie",
  "74": "Haute-Savoie",
  "75": "Paris",
  "76": "Seine-Maritime",
  "77": "Seine-et-Marne",
  "78": "Yvelines",
  "79": "Deux-Sèvres",
  "80": "Somme",
  "81": "Tarn",
  "82": "Tarn-et-Garonne",
  "83": "Var",
  "84": "Vaucluse",
  "85": "Vendée",
  "86": "Vienne",
  "87": "Haute-Vienne",
  "88": "Vosges",
  "89": "Yonne",
  "90": "Territoire de Belfort",
  "91": "Essonne",
  "92": "Hauts-de-Seine",
  "93": "Seine-Saint-Denis",
  "94": "Val-de-Marne",
  "95": "Val-d'Oise",
  "971": "Guadeloupe",
  "972": "Martinique",
  "973": "Guyane",
  "974": "La Réunion",
  "976": "Mayotte",
};

/**
 * Sélectionne les offres d'affiliation selon la logique de priorité
 * (Copiée depuis newsletters.ts pour réutilisation)
 */
const selectAffiliateOffers = async (
  country: string,
  departmentCode: string,
  limit: number,
  updateStats: boolean
): Promise<Array<{ id: string }>> => {
  const offers = await prisma.affiliateOffer.findMany({
    where: { active: true },
  });

  // Filtrer par pays et département
  const matchesDepartment = (offer: any, dept: string) => {
    if (!offer.departments || offer.departments.length === 0) return true;
    if (offer.departments.includes("All")) return true;
    return offer.departments.includes(dept);
  };

  const matchesCountry = (offer: any) => {
    if (!offer.countries || offer.countries.length === 0) return true;
    if (offer.countries.includes("All")) return true;
    return offer.countries.includes(country);
  };

  const filtered = offers
    .filter((o) => matchesCountry(o))
    .filter((o) => matchesDepartment(o, departmentCode));

  // Trier par priorité
  const sorted = filtered.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;

    if (a.rotationEnabled !== b.rotationEnabled) {
      return a.rotationEnabled ? 1 : -1;
    }

    if (!a.rotationEnabled && !b.rotationEnabled) {
      return a.createdAt.getTime() - b.createdAt.getTime();
    }

    const aLast = a.lastServedAt ? a.lastServedAt.getTime() : 0;
    const bLast = b.lastServedAt ? b.lastServedAt.getTime() : 0;
    if (aLast !== bLast) return aLast - bLast;

    if (a.servedCount !== b.servedCount) return a.servedCount - b.servedCount;

    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  return sorted.slice(0, limit);
};
