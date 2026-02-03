import { prisma } from '../db/prisma.js';
import type { NewsletterConfig } from '@prisma/client';
import { createNewsletterQueue, NEWSLETTER_JOB_NAME } from '../queues/newsletterQueue.js';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { selectAffiliateOffers, isAdActive, getDepartmentsForCountry } from '../services/newsletterSelection.js';

/**
 * Cron Job pour générer automatiquement les newsletters
 * Doit être exécuté toutes les heures pour vérifier les configs
 */
export const generatePendingNewsletters = async () => {
  try {
    logger.info('Checking for pending newsletter generation...');

    // Récupérer toutes les configurations actives
    const activeConfigs = await prisma.newsletterConfig.findMany({
      where: { active: true },
    });

    if (activeConfigs.length === 0) {
      logger.info('No active newsletter configurations found');
      return;
    }

    const now = new Date();

    for (const configItem of activeConfigs) {
      try {
        const departments = getDepartmentsForCountry(configItem.country);

        if (departments.length === 0) {
          logger.warn(`No departments found for country ${configItem.country}`);
          continue;
        }

        // Pour chaque département, créer un job séparé
        for (const department of departments) {
          // Vérifier si un job existe déjà pour ce département et cette période
          const { exists, scheduledAt } = await findExistingJob(configItem, department.code, now);

          if (exists) {
            continue;
          }

          // Vérifier les abonnés actifs pour ce département
          const activeSubscribers = await prisma.subscriber.count({
            where: { status: 'ACTIVE', country: configItem.country, department: department.code },
          });

          if (activeSubscribers === 0) {
            logger.debug(`No active subscribers for ${configItem.country}/${department.code} - skipping`);
            continue;
          }

          // Créer le job pour ce département
          const job = await createNewsletterJob(configItem, department.code, scheduledAt);

          if (job) {
            logger.info(`Created newsletter job ${job.id} for ${configItem.country}/${department.code}`);

            // Ajouter à la queue BullMQ pour envoi
            if (config.REDIS_URL) {
              const { queue } = createNewsletterQueue();
              await queue.add(NEWSLETTER_JOB_NAME, { jobId: job.id });
              await queue.close();
            } else {
              logger.warn(`REDIS_URL not configured - job created but not queued`);
            }
          }
        }
      } catch (error) {
        logger.error(`Error processing newsletter config for ${configItem.country}: ${error}`);
      }
    }
  } catch (error) {
    logger.error(`Error in generatePendingNewsletters: ${error}`);
  }
};

/**
 * Vérifie si un job existe déjà pour cette période et ce département
 */
const findExistingJob = async (
  configItem: NewsletterConfig,
  departmentCode: string,
  now: Date,
): Promise<{ exists: boolean; scheduledAt: Date }> => {
  const { frequency, day, time } = configItem;

  // Calculer la date du dernier envoi prévu
  const lastScheduledDate = calculateLastScheduledDate(frequency, day, time, now);

  // Chercher un job déjà créé pour cette date et ce département
  const existingJob = await prisma.newsletterJob.findFirst({
    where: {
      configId: configItem.id,
      departmentCode,
      scheduledAt: {
        gte: lastScheduledDate.start,
        lte: lastScheduledDate.end,
      },
    },
  });

  return { exists: !!existingJob, scheduledAt: lastScheduledDate.scheduledAt };
};

/**
 * Calcule la date du dernier envoi prévu selon la fréquence
 */
const calculateLastScheduledDate = (
  frequency: string,
  day: string | null,
  time: string,
  now: Date,
): { start: Date; end: Date; scheduledAt: Date } => {
  const [hour, minute] = time.split(':').map(Number);
  const scheduledDate = new Date(now);

  // Ajuster l'heure
  scheduledDate.setHours(hour, minute, 0, 0);

  // Calculer la date selon la fréquence
  if (frequency === 'daily') {
    // Pour les fréquences quotidiennes, day est null
    // Si l'heure est passée aujourd'hui, le job a déjà été créé pour aujourd'hui
    if (scheduledDate > now) {
      scheduledDate.setDate(scheduledDate.getDate() - 1);
    }
  } else if (frequency === 'weekly') {
    // Trouver le dernier jour spécifié
    if (!day) {
      throw new Error('Day is required for weekly frequency');
    }
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const targetDay = days.indexOf(day);

    // Reculer jusqu'au jour cible
    const currentDay = scheduledDate.getDay();
    const daysToSubtract =
      currentDay >= targetDay ? currentDay - targetDay : 7 - (targetDay - currentDay);

    scheduledDate.setDate(scheduledDate.getDate() - daysToSubtract);

    // Si l'heure est passée, on a déjà créé le job pour aujourd'hui
    if (scheduledDate > now) {
      scheduledDate.setDate(scheduledDate.getDate() - 7);
    }
  } else if (frequency === 'monthly') {
    // Le jour du mois (1-31)
    if (!day) {
      throw new Error('Day is required for monthly frequency');
    }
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

  return { start, end, scheduledAt: scheduledDate };
};

/**
 * Crée un nouveau NewsletterJob pour un département spécifique et le remplit avec les items
 */
const createNewsletterJob = async (
  configItem: NewsletterConfig,
  departmentCode: string,
  scheduledAt: Date,
) => {
  const { country, id: configId } = configItem;

  // Créer le job pour ce département
  const job = await prisma.newsletterJob.create({
    data: {
      configId,
      country,
      departmentCode,
      scheduledAt,
      status: 'PENDING',
    },
  });

  // Remplir le job avec les items (annonces "ALL" + annonces du département)
  await fillNewsletterJob(job.id, country, departmentCode);

  return job;
};

/**
 * Vérifie si une annonce correspond au département
 * Gère les cas : "All", département unique, ou liste de départements
 */
const matchesDepartment = (adDepartment: string, targetDepartment: string): boolean => {
  // Annonce nationale
  if (adDepartment === 'All') return true;

  // Annonce départementale exacte
  if (adDepartment === targetDepartment) return true;

  // Liste de départements (ex: "75,13,69")
  if (adDepartment.includes(',')) {
    const departments = adDepartment.split(',').map((d) => d.trim());
    return departments.includes(targetDepartment);
  }

  return false;
};

/**
 * Remplit un job avec les items (ads clients "ALL" + départementales + affiliations)
 */
const fillNewsletterJob = async (jobId: string, country: string, departmentCode: string) => {
  const maxSlots = 10;
  let position = 0;

  // Récupérer toutes les annonces candidates (premium + standard)
  const allAds = await prisma.ad.findMany({
    where: {
      status: { in: ['PUBLISHED', 'SCHEDULED'] },
      country,
    },
    orderBy: [
      { isPremium: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  // Filtrer : département + dates actives
  const filteredAds = allAds.filter((ad) =>
    matchesDepartment(ad.department, departmentCode) && isAdActive(ad)
  );

  // Créer les items (max 10)
  for (const ad of filteredAds) {
    if (position >= maxSlots) break;

    await prisma.newsletterItem.create({
      data: {
        jobId,
        type: 'CLIENT',
        adId: ad.id,
        position: position++,
      },
    });
  }

  // Compléter avec les affiliations
  if (position < maxSlots) {
    const affiliates = await selectAffiliateOffers(
      country,
      departmentCode,
      maxSlots - position,
      true, // updateUsage = true
    );

    for (const affiliate of affiliates) {
      if (position >= maxSlots) break;

      await prisma.newsletterItem.create({
        data: {
          jobId,
          type: 'AFFILIATE',
          affiliateId: affiliate.id,
          position: position++,
        },
      });
    }
  }

  logger.info(`Filled newsletter job ${jobId} for ${departmentCode} with ${position} items`);
};
