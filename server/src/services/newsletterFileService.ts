import fs from 'fs/promises';
import path from 'path';
import { logger } from '../logger.js';
import type { NewsletterJobWithItems } from './newsletterService.js';

/**
 * Service de sauvegarde automatique des newsletters envoyées
 *
 * Structure des dossiers :
 * /Campagnes/
 *   ├── {pays}/
 *   │   ├── {YYYY-MM-DD}/
 *   │   │   ├── newsletter-{pays}-{dept}-{timestamp}.html
 */

const CAMPAIGNS_BASE_DIR = path.join(process.cwd(), 'Campagnes');

/**
 * Génère le nom de fichier pour une newsletter
 * Format : newsletter-{pays}-{dept}-{timestamp}.html
 */
const generateFileName = (country: string, departmentCode: string | null, date: Date): string => {
  const timestamp = date.toISOString().split('T')[0]; // YYYY-MM-DD
  const dept = departmentCode || 'ALL';
  const normalizedCountry = country.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // Enlever les accents
  return `newsletter-${normalizedCountry}-${dept}-${timestamp}.html`;
};

/**
 * Génère le chemin complet du dossier pour une newsletter
 * Format : /Campagnes/{pays}/{YYYY-MM-DD}/
 */
const generateFolderPath = (country: string, date: Date): string => {
  const normalizedCountry = country.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
  return path.join(CAMPAIGNS_BASE_DIR, normalizedCountry, dateStr);
};

/**
 * Crée la structure de dossiers si elle n'existe pas
 */
const ensureFolderExists = async (folderPath: string): Promise<void> => {
  try {
    await fs.mkdir(folderPath, { recursive: true });
    logger.debug({ folderPath }, 'Campaign folder created or already exists');
  } catch (error) {
    logger.error({ error, folderPath }, 'Failed to create campaign folder');
    throw error;
  }
};

/**
 * Sauvegarde le HTML d'une newsletter envoyée
 *
 * @param job - Le job newsletter avec ses items
 * @param htmlContent - Le contenu HTML à sauvegarder
 * @returns Le chemin complet du fichier sauvegardé
 */
export const saveNewsletterHtml = async (
  job: NewsletterJobWithItems,
  htmlContent: string,
): Promise<string> => {
  try {
    const date = job.scheduledAt || new Date();
    const folderPath = generateFolderPath(job.country, date);
    const fileName = generateFileName(job.country, job.departmentCode, date);
    const filePath = path.join(folderPath, fileName);

    // Créer la structure de dossiers
    await ensureFolderExists(folderPath);

    // Sauvegarder le fichier HTML
    await fs.writeFile(filePath, htmlContent, 'utf-8');

    logger.info(
      {
        jobId: job.id,
        country: job.country,
        department: job.departmentCode,
        filePath,
      },
      'Newsletter HTML saved successfully',
    );

    return filePath;
  } catch (error) {
    logger.error(
      {
        error,
        jobId: job.id,
        country: job.country,
        department: job.departmentCode,
      },
      'Failed to save newsletter HTML',
    );
    throw error;
  }
};

/**
 * Récupère le contenu HTML d'une newsletter sauvegardée
 *
 * @param country - Le pays
 * @param departmentCode - Le code département
 * @param date - La date de la newsletter
 * @returns Le contenu HTML du fichier
 */
export const getNewsletterHtml = async (
  country: string,
  departmentCode: string | null,
  date: Date,
): Promise<string | null> => {
  try {
    const folderPath = generateFolderPath(country, date);
    const fileName = generateFileName(country, departmentCode, date);
    const filePath = path.join(folderPath, fileName);

    const content = await fs.readFile(filePath, 'utf-8');
    return content;
  } catch (error) {
    logger.warn(
      {
        error,
        country,
        department: departmentCode,
      },
      'Newsletter HTML file not found',
    );
    return null;
  }
};

/**
 * Liste toutes les newsletters sauvegardées pour un pays et une date
 *
 * @param country - Le pays
 * @param date - La date (optionnel)
 * @returns La liste des fichiers avec leurs métadonnées
 */
export const listSavedNewsletters = async (
  country: string,
  date?: Date,
): Promise<Array<{ fileName: string; filePath: string; department: string }>> => {
  try {
    const normalizedCountry = country.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const searchPath = date
      ? path.join(CAMPAIGNS_BASE_DIR, normalizedCountry, date.toISOString().split('T')[0])
      : path.join(CAMPAIGNS_BASE_DIR, normalizedCountry);

    const files = await fs.readdir(searchPath);

    const newsletters = await Promise.all(
      files.map(async (fileName) => {
        const filePath = path.join(searchPath, fileName);
        const stats = await fs.stat(filePath);

        if (stats.isFile() && fileName.endsWith('.html')) {
          // Extraire le département du nom de fichier
          // Format : newsletter-{pays}-{dept}-{timestamp}.html
          const parts = fileName.replace('.html', '').split('-');
          const department = parts[parts.length - 2] || 'ALL';

          return { fileName, filePath, department };
        }
        return null;
      }),
    );

    return newsletters.filter((n): n is { fileName: string; filePath: string; department: string } =>
      n !== null
    );
  } catch (error) {
    logger.warn({ error, country, date }, 'No saved newsletters found');
    return [];
  }
};

/**
 * Supprime une newsletter sauvegardée
 *
 * @param country - Le pays
 * @param departmentCode - Le code département
 * @param date - La date de la newsletter
 */
export const deleteNewsletterHtml = async (
  country: string,
  departmentCode: string | null,
  date: Date,
): Promise<void> => {
  try {
    const folderPath = generateFolderPath(country, date);
    const fileName = generateFileName(country, departmentCode, date);
    const filePath = path.join(folderPath, fileName);

    await fs.unlink(filePath);

    logger.info(
      {
        country,
        department: departmentCode,
        filePath,
      },
      'Newsletter HTML deleted successfully',
    );
  } catch (error) {
    logger.error(
      {
        error,
        country,
        department: departmentCode,
      },
      'Failed to delete newsletter HTML',
    );
    throw error;
  }
};
