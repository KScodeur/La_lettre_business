/**
 * Service d'export PDF pour les statistiques
 * Permet de générer des rapports PDF professionnels
 */

import PDFDocument from "pdfkit";
import { prisma } from "../db/prisma.js";

/**
 * Formatte une date au format français
 */
function formatDate(date: Date | string | null): string {
  if (!date) return "N/A";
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
 * Génère un PDF pour les statistiques globales
 */
export async function generateOverviewPdf(userId: string): Promise<Buffer> {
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

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // En-tête
    doc.fontSize(20).font("Helvetica-Bold").text("Rapport de Statistiques", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).font("Helvetica").text(`Généré le ${formatDate(new Date())}`, { align: "center" });
    doc.moveDown();

    // Ligne de séparation
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();

    // Statistiques
    doc.fontSize(14).font("Helvetica-Bold").text("Vue d'ensemble");
    doc.moveDown();

    const stats = [
      { label: "Total des annonces", value: adsCount.toString() },
      { label: "Annonces publiées", value: publishedCount.toString() },
      { label: "Annonces en attente", value: pendingCount.toString() },
      { label: "Total des clics", value: (clicksSum._sum.clicks ?? 0).toString() },
      { label: "CTR moyen", value: `${formatNumber(Number(ctrAvg._avg.ctr ?? 0) * 100, 2)}%` },
    ];

    stats.forEach((stat, index) => {
      doc.fontSize(12).font("Helvetica");
      doc.text(`${stat.label}:`, { continued: true });
      doc.font("Helvetica-Bold").text(` ${stat.value}`);
    });

    doc.end();
  });
}

/**
 * Génère un PDF pour les statistiques d'une annonce
 */
export async function generateAdPdf(adId: string, userId: string): Promise<Buffer> {
  const ad = await prisma.ad.findFirst({
    where: { id: adId, userId },
  });

  if (!ad) {
    throw new Error("Annonce non trouvée");
  }

  // Récupérer l'historique des newsletters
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
          take: 10,
          include: {
            _count: {
              select: { newsletterOpens: true, trackedLinks: true, items: true },
            },
            config: true,
          },
        })
      : [];

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // En-tête
    doc.fontSize(20).font("Helvetica-Bold").text("Rapport d'Annonce", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).font("Helvetica").text(`Généré le ${formatDate(new Date())}`, { align: "center" });
    doc.moveDown();

    // Ligne de séparation
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();

    // Informations de l'annonce
    doc.fontSize(14).font("Helvetica-Bold").text("Informations de l'annonce");
    doc.moveDown();

    const adInfo = [
      { label: "Titre", value: ad.title },
      { label: "Description", value: ad.body?.substring(0, 200) + (ad.body?.length > 200 ? "..." : "") },
      { label: "Département", value: ad.department },
      { label: "Secteur", value: ad.sector },
      { label: "Statut", value: ad.status },
      { label: "Clics totaux", value: ad.clicks.toString() },
      { label: "CTR", value: `${formatNumber(ad.ctr * 100, 2)}%` },
      { label: "Pays", value: ad.country || "Non défini" },
      { label: "Premium", value: ad.isPremium ? "Oui" : "Non" },
      { label: "URL cible", value: ad.targetUrl || "Non défini" },
      { label: "Date de création", value: formatDate(ad.createdAt) },
      { label: "Date de mise à jour", value: formatDate(ad.updatedAt) },
    ];

    adInfo.forEach((info) => {
      doc.fontSize(10).font("Helvetica");
      doc.text(`${info.label}:`, { continued: true });
      doc.font("Helvetica-Bold").text(` ${info.value}`);
    });

    // Historique des newsletters
    if (jobs.length > 0) {
      doc.addPage();
      doc.fontSize(14).font("Helvetica-Bold").text("Historique des Newsletters");
      doc.moveDown();

      // Tableau
      const tableTop = doc.y;
      const headers = ["Date", "Dépt", "Pays", "Statut", "Ouvertures", "Clics"];
      const columnWidths = [80, 40, 60, 60, 70, 60];
      let xOffset = 50;

      // En-têtes du tableau
      doc.fontSize(9).font("Helvetica-Bold");
      headers.forEach((header, i) => {
        doc.text(header, xOffset, tableTop, { width: columnWidths[i] });
        xOffset += columnWidths[i];
      });

      // Ligne de séparation
      doc.moveTo(50, tableTop + 15).lineTo(545, tableTop + 15).stroke();
      let yPosition = tableTop + 25;

      // Données
      jobs.forEach((job) => {
        doc.fontSize(8).font("Helvetica");
        xOffset = 50;

        const rowData = [
          formatDate(job.sentAt || job.scheduledAt),
          job.departmentCode || "N/A",
          job.country ?? job.config?.country ?? "N/A",
          job.status,
          job._count.newsletterOpens.toString(),
          job._count.trackedLinks.toString(),
        ];

        rowData.forEach((data, i) => {
          doc.text(data, xOffset, yPosition, { width: columnWidths[i] });
          xOffset += columnWidths[i];
        });

        yPosition += 20;

        // Nouvelle page si nécessaire
        if (yPosition > 750) {
          doc.addPage();
          yPosition = 50;
        }
      });
    }

    doc.end();
  });
}

/**
 * Génère un PDF pour les statistiques d'une newsletter
 */
export async function generateNewsletterPdf(jobId: string): Promise<Buffer> {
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

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // En-tête
    doc.fontSize(20).font("Helvetica-Bold").text("Rapport de Newsletter", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).font("Helvetica").text(`Généré le ${formatDate(new Date())}`, { align: "center" });
    doc.moveDown();

    // Ligne de séparation
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();

    // Informations de la newsletter
    doc.fontSize(14).font("Helvetica-Bold").text("Informations de la newsletter");
    doc.moveDown();

    const newsletterInfo = [
      { label: "ID Newsletter", value: newsletterJob.id },
      { label: "Date programmée", value: formatDate(newsletterJob.scheduledAt) },
      { label: "Date d'envoi", value: formatDate(newsletterJob.sentAt) },
      { label: "Département", value: newsletterJob.departmentCode || "N/A" },
      { label: "Pays", value: newsletterJob.country ?? newsletterJob.config?.country ?? "N/A" },
      { label: "Statut", value: newsletterJob.status },
      { label: "Emails envoyés", value: totalSent.toString() },
      { label: "Ouvertures uniques", value: uniqueOpens.toString() },
      { label: "Clics uniques", value: uniqueClicks.toString() },
      { label: "Taux d'ouverture", value: `${formatNumber(openRate, 2)}%` },
      { label: "Taux de clic", value: `${formatNumber(clickRate, 2)}%` },
      { label: "Nombre d'articles", value: newsletterJob._count.items.toString() },
    ];

    newsletterInfo.forEach((info) => {
      doc.fontSize(10).font("Helvetica");
      doc.text(`${info.label}:`, { continued: true });
      doc.font("Helvetica-Bold").text(` ${info.value}`);
    });

    // Liste des annonces
    if (newsletterJob.items.length > 0) {
      doc.addPage();
      doc.fontSize(14).font("Helvetica-Bold").text("Annonces incluses");
      doc.moveDown();

      const tableTop = doc.y;
      const headers = ["ID", "Titre", "Dépt", "Secteur"];
      const columnWidths = [80, 250, 50, 100];
      let xOffset = 50;

      // En-têtes du tableau
      doc.fontSize(9).font("Helvetica-Bold");
      headers.forEach((header, i) => {
        doc.text(header, xOffset, tableTop, { width: columnWidths[i] });
        xOffset += columnWidths[i];
      });

      // Ligne de séparation
      doc.moveTo(50, tableTop + 15).lineTo(545, tableTop + 15).stroke();
      let yPosition = tableTop + 25;

      // Données
      newsletterJob.items.forEach((item) => {
        doc.fontSize(8).font("Helvetica");
        xOffset = 50;

        const rowData = [
          item.adId.substring(0, 8) + "...",
          item.ad?.title || "N/A",
          item.ad?.department || "N/A",
          item.ad?.sector || "N/A",
        ];

        rowData.forEach((data, i) => {
          doc.text(data, xOffset, yPosition, { width: columnWidths[i] });
          xOffset += columnWidths[i];
        });

        yPosition += 20;

        if (yPosition > 750) {
          doc.addPage();
          yPosition = 50;
        }
      });
    }

    doc.end();
  });
}
