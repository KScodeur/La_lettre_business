/**
 * Service d'export CSV pour les statistiques
 * Permet d'exporter les données d'analyse en format CSV
 */

import { prisma } from "../db/prisma.js";

export type ExportType = "overview" | "ad" | "newsletter" | "ads-list";

interface OverviewExportData {
  adsCount: number;
  publishedCount: number;
  pendingCount: number;
  totalClicks: number;
  avgCtr: number;
}

interface AdExportData {
  id: string;
  title: string;
  body: string;
  department: string;
  sector: string;
  status: string;
  clicks: number;
  ctr: number;
  country: string | null;
  isPremium: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface NewsletterExportData {
  jobId: string;
  totalSent: number;
  uniqueOpens: number;
  uniqueClicks: number;
  openRate: number;
  clickRate: number;
  itemsCount: number;
  status: string;
  scheduledAt: Date;
  sentAt: Date | null;
}

/**
 * Convertit un tableau d'objets en CSV
 */
function arrayToCsv(data: Record<string, unknown>[]): string {
  if (data.length === 0) return "";

  // En-têtes
  const headers = Object.keys(data[0]);
  const csvRows: string[] = [];

  // Ajouter les en-têtes
  csvRows.push(headers.join(","));

  // Ajouter les lignes
  for (const row of data) {
    const values = headers.map((header) => {
      const value = row[header];
      // Échapper les valeurs qui contiennent des virgules, des guillemets ou des sauts de ligne
      if (value === null || value === undefined) {
        return '""';
      }
      const stringValue = String(value);
      if (
        stringValue.includes(",") ||
        stringValue.includes('"') ||
        stringValue.includes("\n")
      ) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    });
    csvRows.push(values.join(","));
  }

  return csvRows.join("\n");
}

/**
 * Formatte une date au format français
 */
function formatDate(date: Date | string | null): string {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formatte un nombre au format français
 */
function formatNumber(num: number, decimals = 2): string {
  return num.toFixed(decimals).replace(".", ",");
}

/**
 * Exporte les statistiques globales d'un utilisateur en CSV
 */
export async function exportOverviewCsv(userId: string): Promise<string> {
  const [adsCount, publishedCount, pendingCount, clicksSum, ctrAvg] =
    await Promise.all([
      prisma.ad.count({ where: { userId } }),
      prisma.ad.count({ where: { userId, status: "PUBLISHED" } }),
      prisma.ad.count({ where: { userId, status: "PENDING" } }),
      prisma.ad.aggregate({
        where: { userId },
        _sum: { clicks: true },
      }),
      prisma.ad.aggregate({
        where: { userId },
        _avg: { ctr: true },
      }),
    ]);

  const data = [
    {
      Métrique: "Total des annonces",
      Valeur: adsCount,
    },
    {
      Métrique: "Annonces publiées",
      Valeur: publishedCount,
    },
    {
      Métrique: "Annonces en attente",
      Valeur: pendingCount,
    },
    {
      Métrique: "Total des clics",
      Valeur: clicksSum._sum.clicks ?? 0,
    },
    {
      Métrique: "CTR moyen",
      Valeur: `${formatNumber(Number(ctrAvg._avg.ctr ?? 0) * 100, 2)}%`,
    },
  ];

  return arrayToCsv(data);
}

/**
 * Exporte les statistiques d'une annonce en CSV
 */
export async function exportAdCsv(adId: string, userId: string): Promise<string> {
  const ad = await prisma.ad.findFirst({
    where: { id: adId, userId },
  });

  if (!ad) {
    throw new Error("Annonce non trouvée");
  }

  // Informations générales de l'annonce
  const adInfo = [
    {
      "Champ": "ID de l'annonce",
      Valeur: ad.id,
    },
    {
      Champ: "Titre",
      Valeur: ad.title,
    },
    {
      Champ: "Description",
      Valeur: ad.body?.substring(0, 100) + (ad.body?.length > 100 ? "..." : ""),
    },
    {
      Champ: "Département",
      Valeur: ad.department,
    },
    {
      Champ: "Secteur",
      Valeur: ad.sector,
    },
    {
      Champ: "Statut",
      Valeur: ad.status,
    },
    {
      Champ: "Clics totaux",
      Valeur: ad.clicks,
    },
    {
      Champ: "CTR",
      Valeur: `${formatNumber(ad.ctr * 100, 2)}%`,
    },
    {
      Champ: "Pays",
      Valeur: ad.country || "Non défini",
    },
    {
      Champ: "Premium",
      Valeur: ad.isPremium ? "Oui" : "Non",
    },
    {
      Champ: "URL cible",
      Valeur: ad.targetUrl || "Non défini",
    },
    {
      Champ: "Date de création",
      Valeur: formatDate(ad.createdAt),
    },
    {
      Champ: "Date de mise à jour",
      Valeur: formatDate(ad.updatedAt),
    },
  ];

  // Historique des newsletters
  const newsletterItems = await prisma.newsletterItem.findMany({
    where: { adId: ad.id },
    include: { job: true },
  });

  const jobIds = Array.from(new Set(newsletterItems.map((item) => item.jobId)));
  const jobs =
    jobIds.length > 0
      ? await prisma.newsletterJob.findMany({
          where: { id: { in: jobIds } },
          orderBy: { scheduledAt: "desc" },
          include: {
            _count: {
              select: { newsletterOpens: true, trackedLinks: true, items: true },
            },
            config: true,
          },
        })
      : [];

  const newsletterHistory = jobs.map((job) => ({
    "ID Newsletter": job.id,
    "Date d'envoi": formatDate(job.sentAt || job.scheduledAt),
    Département: job.departmentCode || "N/A",
    Pays: job.country ?? job.config?.country ?? "N/A",
    Statut: job.status,
    "Ouvertures": job._count.newsletterOpens,
    Clics: job._count.trackedLinks,
    "Nb. articles": job._count.items,
  }));

  // Combiner les sections
  let csv = "=== INFORMATIONS GÉNÉRALES ===\n\n";
  csv += arrayToCsv(adInfo);
  csv += "\n\n=== HISTORIQUE DES NEWSLETTERS ===\n\n";
  csv += arrayToCsv(newsletterHistory);

  return csv;
}

/**
 * Exporte les statistiques d'une newsletter en CSV
 */
export async function exportNewsletterCsv(jobId: string): Promise<string> {
  const newsletterJob = await prisma.newsletterJob.findUnique({
    where: { id: jobId },
    include: {
      config: true,
      _count: { select: { items: true } },
      items: {
        include: {
          ad: true,
        },
      },
    },
  });

  if (!newsletterJob) {
    throw new Error("Newsletter non trouvée");
  }

  const whereClause = newsletterJob.config
    ? { status: "ACTIVE", country: newsletterJob.config.country }
    : { status: "ACTIVE" };

  const totalSent = await prisma.subscriber.count({
    where: whereClause,
  });

  const uniqueOpens = await prisma.newsletterOpen.count({
    where: { jobId },
    distinct: ["subscriberId"],
  });

  const uniqueClicks = await prisma.trackedLink.count({
    where: {
      jobId,
      clickedAt: { not: null },
    },
    distinct: ["subscriberId"],
  });

  const openRate = totalSent > 0 ? (uniqueOpens / totalSent) * 100 : 0;
  const clickRate = totalSent > 0 ? (uniqueClicks / totalSent) * 100 : 0;

  // Informations générales
  const newsletterInfo = [
    {
      "Champ": "ID Newsletter",
      Valeur: newsletterJob.id,
    },
    {
      Champ: "Date programmée",
      Valeur: formatDate(newsletterJob.scheduledAt),
    },
    {
      Champ: "Date d'envoi",
      Valeur: formatDate(newsletterJob.sentAt),
    },
    {
      Champ: "Département",
      Valeur: newsletterJob.departmentCode || "N/A",
    },
    {
      Champ: "Pays",
      Valeur: newsletterJob.country ?? newsletterJob.config?.country ?? "N/A",
    },
    {
      Champ: "Statut",
      Valeur: newsletterJob.status,
    },
    {
      Champ: "Emails envoyés",
      Valeur: totalSent,
    },
    {
      Champ: "Ouvertures uniques",
      Valeur: uniqueOpens,
    },
    {
      Champ: "Clics uniques",
      Valeur: uniqueClicks,
    },
    {
      Champ: "Taux d'ouverture",
      Valeur: `${formatNumber(openRate, 2)}%`,
    },
    {
      Champ: "Taux de clic",
      Valeur: `${formatNumber(clickRate, 2)}%`,
    },
    {
      Champ: "Nombre d'articles",
      Valeur: newsletterJob._count.items,
    },
  ];

  // Liste des annonces incluses
  const adsList = newsletterJob.items.map((item) => ({
    "ID Annonce": item.adId,
    Titre: item.ad?.title || "N/A",
    Département: item.ad?.department || "N/A",
    Secteur: item.ad?.sector || "N/A",
  }));

  // Combiner les sections
  let csv = "=== INFORMATIONS GÉNÉRALES ===\n\n";
  csv += arrayToCsv(newsletterInfo);
  csv += "\n\n=== ANNONCES INCLUSES ===\n\n";
  csv += arrayToCsv(adsList);

  return csv;
}

/**
 * Exporte la liste de toutes les annonces d'un utilisateur en CSV
 */
export async function exportAdsListCsv(userId: string): Promise<string> {
  const ads = await prisma.ad.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  const data = ads.map((ad) => ({
    ID: ad.id,
    Titre: ad.title,
    Département: ad.department,
    Secteur: ad.sector,
    Statut: ad.status,
    Clics: ad.clicks,
    "CTR (%)": formatNumber(ad.ctr * 100, 2),
    Premium: ad.isPremium ? "Oui" : "Non",
    Pays: ad.country || "N/A",
    "Date de création": formatDate(ad.createdAt),
    "Date de mise à jour": formatDate(ad.updatedAt),
  }));

  return arrayToCsv(data);
}
