import { generatePendingNewsletters } from "./newsletterScheduler.js";
import { logger } from "../logger.js";

/**
 * Démarrer le cron job pour la génération automatique des newsletters
 * Exécute toutes les heures (3600000 ms)
 */
let cronInterval: NodeJS.Timeout | null = null;

export const startNewsletterCron = () => {
  if (cronInterval) {
    logger.warn("Newsletter cron is already running");
    return;
  }

  logger.info("Starting newsletter generation cron...");

  // Exécuter immédiatement au démarrage
  generatePendingNewsletters();

  // Puis exécuter toutes les heures
  cronInterval = setInterval(() => {
    logger.info("Running scheduled newsletter generation...");
    generatePendingNewsletters();
  }, 3600000); // 1 heure = 3600000 ms

  logger.info("Newsletter cron started - runs every hour");
};

/**
 * Arrêter le cron job
 */
export const stopNewsletterCron = () => {
  if (cronInterval) {
    clearInterval(cronInterval);
    cronInterval = null;
    logger.info("Newsletter cron stopped");
  }
};
