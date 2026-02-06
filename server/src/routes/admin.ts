import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { config } from "../config.js";
import { sendMail } from "../services/mailer.js";

export const adminRouter = Router();

adminRouter.get("/users", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { joinedAt: "desc" } });
    return res.json(users);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/users/:id/status", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z.object({ status: z.enum(["ACTIVE", "BANNED"]) }).parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { status: payload.status },
    });
    return res.json(user);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/users/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({
        name: z.string().min(1).optional(),
        email: z.string().email().optional(),
        role: z.enum(["ADMIN", "ADVERTISER", "GUEST"]).optional(),
        companyName: z.string().max(255).optional(),
        address: z.string().max(255).optional(),
        siret: z.string().max(64).optional(),
        vatNumber: z.string().max(64).optional(),
      })
      .refine((data) => Object.keys(data).length > 0, {
        message: "Au moins un champ doit être renseigné",
      })
      .parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: payload,
    });
    return res.json(user);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/users/:id/credits", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z.object({ amount: z.number().int().positive() }).parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        credits: {
          increment: payload.amount,
        },
      },
    });
    return res.json(user);
  } catch (error) {
    return next(error);
  }
});

adminRouter.get("/ads", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const ads = await prisma.ad.findMany({
      where: { status: status as any },
      orderBy: { createdAt: "desc" },
      include: { user: true },
    });
    const formatted = ads.map((ad) => ({
      ...ad,
      dailyClicks: Array.isArray(ad.dailyClicks)
        ? ad.dailyClicks
        : ad.dailyClicks
          ? Object.entries(ad.dailyClicks as Record<string, number>)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([, clicks]) => clicks)
          : [],
    }));
    return res.json(formatted);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/ads/:id/status", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = z
      .object({ status: z.enum(["DRAFT", "PENDING", "PUBLISHED", "SCHEDULED", "REJECTED"]) })
      .parse(req.body);
    const ad = await prisma.ad.update({
      where: { id: req.params.id },
      data: { status: payload.status },
    });
    if (config.SMTP_FROM) {
      const user = await prisma.user.findUnique({ where: { id: ad.userId } });
      if (user?.email) {
        try {
          await sendMail({
            from: config.SMTP_FROM,
            to: user.email,
            subject: "Mise a jour de votre annonce",
            html: `<p>Le statut de votre annonce <strong>${ad.title}</strong> est maintenant : <strong>${payload.status}</strong>.</p>`,
          });
        } catch {
          // Ignore notification failures.
        }
      }
    }
    return res.json(ad);
  } catch (error) {
    return next(error);
  }
});

const adminAdSchema = z.object({
  title: z.string().min(3).optional(),
  body: z.string().min(10).optional(),
  department: z.string().min(2).optional(),
  sector: z.string().min(2).optional(),
  country: z.string().min(2).optional(),
  ctaText: z.string().optional(),
  targetUrl: z.string().url().optional(),
  imageUrl: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  price: z.number().int().optional(),
  isPremium: z.boolean().optional(),
});

adminRouter.patch("/ads/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = adminAdSchema.parse(req.body);
    if (!Object.keys(payload).length) {
      return res.status(400).json({ message: "Au moins un champ doit être renseigné" });
    }
    const ad = await prisma.ad.update({
      where: { id: req.params.id },
      data: {
        ...payload,
        startDate: payload.startDate ? new Date(payload.startDate) : undefined,
        endDate: payload.endDate ? new Date(payload.endDate) : undefined,
      },
    });
    return res.json(ad);
  } catch (error) {
    return next(error);
  }
});

const requestEditSchema = z.object({
  message: z.string().min(5),
});

adminRouter.post("/ads/:id/request-edit", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = requestEditSchema.parse(req.body);
    const ad = await prisma.ad.findUnique({
      where: { id: req.params.id },
      include: { user: true },
    });
    if (!ad) {
      return res.status(404).json({ message: "Annonce introuvable" });
    }
    if (config.SMTP_FROM && ad.user?.email) {
      const subject = `Modification requise pour votre annonce "${ad.title}"`;
      await sendMail({
        from: config.SMTP_FROM,
        to: ad.user.email,
        subject,
        html: `<p>L'administrateur a demandé une mise à jour :</p><p>${payload.message}</p><p><strong>Titre :</strong> ${ad.title}</p><p><strong>Référence client :</strong> ${ad.user.name} - ${ad.user.email}</p>`,
      });
    }
    return res.json({ message: "Notification envoyée" });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get("/transactions", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const transactions = await prisma.transaction.findMany({
      include: { user: true, pack: true },
      orderBy: { createdAt: "desc" },
    });
    return res.json(transactions);
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/transactions/:id/refund", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: req.params.id },
    });
    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }
    if (transaction.status !== "COMPLETED") {
      return res.status(400).json({ message: "Transaction not refundable" });
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: transaction.userId } });
      if (!user) {
        throw new Error("User not found");
      }
      const nextCredits = Math.max(0, user.credits - transaction.credits);
      await tx.user.update({
        where: { id: user.id },
        data: { credits: nextCredits },
      });
      return tx.transaction.update({
        where: { id: transaction.id },
        data: { status: "REFUNDED" },
      });
    });

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

// Liste des départements français avec leurs noms
const FRENCH_DEPARTMENTS: Record<string, string> = {
  "01": "Ain", "02": "Aisne", "03": "Allier", "04": "Alpes-de-Haute-Provence", "05": "Hautes-Alpes",
  "06": "Alpes-Maritimes", "07": "Ardèche", "08": "Ardennes", "09": "Ariège", "10": "Aube",
  "11": "Aude", "12": "Aveyron", "13": "Bouches-du-Rhône", "14": "Calvados", "15": "Cantal",
  "16": "Charente", "17": "Charente-Maritime", "18": "Cher", "19": "Corrèze", "2A": "Corse-du-Sud",
  "2B": "Haute-Corse", "21": "Côte-d'Or", "22": "Côtes-d'Armor", "23": "Creuse", "24": "Dordogne",
  "25": "Doubs", "26": "Drôme", "27": "Eure", "28": "Eure-et-Loir", "29": "Finistère",
  "30": "Gard", "31": "Haute-Garonne", "32": "Gers", "33": "Gironde", "34": "Hérault",
  "35": "Ille-et-Vilaine", "36": "Indre", "37": "Indre-et-Loire", "38": "Isère", "39": "Jura",
  "40": "Landes", "41": "Loir-et-Cher", "42": "Loire", "43": "Haute-Loire", "44": "Loire-Atlantique",
  "45": "Loiret", "46": "Lot", "47": "Lot-et-Garonne", "48": "Lozère", "49": "Maine-et-Loire",
  "50": "Manche", "51": "Marne", "52": "Haute-Marne", "53": "Mayenne", "54": "Meurthe-et-Moselle",
  "55": "Meuse", "56": "Morbihan", "57": "Moselle", "58": "Nièvre", "59": "Nord",
  "60": "Oise", "61": "Orne", "62": "Pas-de-Calais", "63": "Puy-de-Dôme", "64": "Pyrénées-Atlantiques",
  "65": "Hautes-Pyrénées", "66": "Pyrénées-Orientales", "67": "Bas-Rhin", "68": "Haut-Rhin", "69": "Rhône",
  "70": "Haute-Saône", "71": "Saône-et-Loire", "72": "Sarthe", "73": "Savoie", "74": "Haute-Savoie",
  "75": "Paris", "76": "Seine-Maritime", "77": "Seine-et-Marne", "78": "Yvelines", "79": "Deux-Sèvres",
  "80": "Somme", "81": "Tarn", "82": "Tarn-et-Garonne", "83": "Var", "84": "Vaucluse",
  "85": "Vendée", "86": "Vienne", "87": "Haute-Vienne", "88": "Vosges", "89": "Yonne",
  "90": "Territoire de Belfort", "91": "Essonne", "92": "Hauts-de-Seine", "93": "Seine-Saint-Denis",
  "94": "Val-de-Marne", "95": "Val-d'Oise", "971": "Guadeloupe", "972": "Martinique",
  "973": "Guyane", "974": "La Réunion", "976": "Mayotte",
};

adminRouter.get("/fill-rate", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { country = "France" } = req.query;
    const maxSlots = 10;

    // Récupérer toutes les annonces clients actives
    const allAds = await prisma.ad.findMany({
      where: {
        status: { in: ["PUBLISHED", "SCHEDULED"] },
        country: country as string,
      },
      select: {
        department: true,
        isPremium: true,
      },
    });

    // Récupérer toutes les affiliations actives
    const allAffiliates = await prisma.affiliateOffer.findMany({
      where: { active: true },
      select: {
        departments: true,
        countries: true,
      },
    });

    // Calculer pour chaque département
    const results = [];

    for (const [deptCode, deptName] of Object.entries(FRENCH_DEPARTMENTS)) {
      // Compter les annonces clients pour ce département
      const clientAds = allAds.filter(ad =>
        ad.department.includes(deptCode)
      ).length;

      // Compter les affiliations disponibles pour ce département
      const affiliateOffers = allAffiliates.filter(aff =>
        (aff.countries.includes("All") || aff.countries.includes(country as string)) &&
        (aff.departments.includes("All") || aff.departments.includes(deptCode))
      ).length;

      const totalAvailable = clientAds + affiliateOffers;
      const fillRate = Math.min(100, Math.round((totalAvailable / maxSlots) * 100));

      let status: "OK" | "WARNING" | "FULL" = "OK";
      if (fillRate >= 100) status = "FULL";
      else if (fillRate > 80) status = "WARNING";

      results.push({
        department: deptCode,
        departmentName: deptName,
        clientAds,
        affiliateOffers,
        totalAvailable,
        maxSlots,
        fillRate,
        status,
      });
    }

    // Trier par taux de remplissage décroissant
    results.sort((a, b) => b.fillRate - a.fillRate);

    return res.json(results);
  } catch (error) {
    return next(error);
  }
});

// Analytics pour le dashboard admin (revenue, distribution, etc.)
adminRouter.get("/analytics", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    // Récupérer les transactions des 6 derniers mois
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const transactions = await prisma.transaction.findMany({
      where: {
        status: "COMPLETED",
        createdAt: { gte: sixMonthsAgo },
      },
      include: { pack: true },
    });

    // Calculer le revenue par mois
    const revenueByMonth: Record<string, number> = {};
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];

    transactions.forEach(tx => {
      const date = new Date(tx.createdAt);
      const monthKey = monthNames[date.getMonth()] || date.toLocaleString('fr-FR', { month: 'short' });
      const amount = tx.amount || 0;
      revenueByMonth[monthKey] = (revenueByMonth[monthKey] || 0) + amount;
    });

    const revenueData = monthNames.map(name => ({
      name: name,
      value: revenueByMonth[name] || 0,
    }));

    // Distribution par type de campagne (spot vs network)
    const ads = await prisma.ad.findMany({
      where: { status: { in: ["PUBLISHED", "SCHEDULED"] } },
      select: { department: true },
    });

    let spotCount = 0;
    let networkCount = 0;

    ads.forEach(ad => {
      const departments = ad.department.split(',').map(d => d.trim());
      if (departments.length > 1) {
        networkCount++;
      } else {
        spotCount++;
      }
    });

    const total = ads.length || 1; // Éviter division par zéro
    const adsDistributionData = [
      { name: "Spot Local", value: Math.round((spotCount / total) * 100), color: "#4F46E5" },
      { name: "Network", value: Math.round((networkCount / total) * 100), color: "#F59E0B" },
    ];

    // Distribution par secteur
    const sectorCounts: Record<string, number> = {};
    ads.forEach(ad => {
      const sector = ad.sector || "Non défini";
      sectorCounts[sector] = (sectorCounts[sector] || 0) + 1;
    });

    const sectorDistributionData = Object.entries(sectorCounts)
      .map(([name, value]) => {
        const colorMap: Record<string, string> = {
          "Immobilier": "#4F46E5",
          "Services B2B": "#10B981",
          "Tech / SaaS": "#F59E0B",
          "Finance": "#6366F1",
        };
        return {
          name,
          value,
          color: colorMap[name] || "#8B5CF6",
        };
      })
      .slice(0, 6);

    return res.json({
      revenue: revenueData,
      adsDistribution: adsDistributionData,
      sectorDistribution: sectorDistributionData,
    });
  } catch (error) {
    return next(error);
  }
});

// Top clients par dépenses
adminRouter.get("/top-clients", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: "ADVERTISER" },
      include: {
        transactions: {
          where: { status: "COMPLETED" },
        },
        ads: {
          where: { status: { in: ["PUBLISHED", "SCHEDULED"] } },
        },
      },
    });

    // Calculer le total dépensé par utilisateur
    const usersWithSpending = users.map(user => {
      const totalSpent = user.transactions.reduce((sum, tx) => sum + (tx.amount || 0), 0);
      return {
        ...user,
        totalSpent,
      };
    });

    // Trier par dépenses et prendre les top 10
    const topClients = usersWithSpending
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10);

    return res.json(topClients);
  } catch (error) {
    return next(error);
  }
});

// Inventory stats par département
adminRouter.get("/inventory", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { period = "next_week", country = "France" } = req.query;

    // Calculer la date limite selon la période
    const endDate = new Date();
    if (period === "next_week") {
      endDate.setDate(endDate.getDate() + 7);
    } else {
      endDate.setMonth(endDate.getMonth() + 1);
    }

    const maxSlots = 10;

    // Récupérer toutes les annonces actives pour la période
    const allAds = await prisma.ad.findMany({
      where: {
        status: { in: ["PUBLISHED", "SCHEDULED"] },
        country: country as string,
        OR: [
          { endDate: null }, // Pas de date de fin
          { endDate: { gte: new Date() } }, // Date de fin dans le futur
        ],
      },
      select: {
        department: true,
        price: true,
      },
    });

    // Récupérer toutes les affiliations actives
    const allAffiliates = await prisma.affiliateOffer.findMany({
      where: { active: true },
      select: {
        departments: true,
        countries: true,
      },
    });

    const results = [];

    for (const [deptCode, deptName] of Object.entries(FRENCH_DEPARTMENTS)) {
      const deptAds = allAds.filter(ad => ad.department.includes(deptCode));
      const clientAds = deptAds.length;

      const affiliateOffers = allAffiliates.filter(aff =>
        (aff.countries.includes("All") || aff.countries.includes(country as string)) &&
        (aff.departments.includes("All") || aff.departments.includes(deptCode))
      ).length;

      const totalBooked = clientAds + affiliateOffers;
      const capacity = maxSlots;
      const fillRate = Math.min(100, Math.round((totalBooked / capacity) * 100));

      // Estimer le revenu (basé sur les prix des ads)
      const revenue = deptAds.reduce((sum, ad) => sum + (ad.price || 0), 0);

      results.push({
        departmentCode: deptCode,
        departmentName: deptName,
        capacity,
        booked: totalBooked,
        fillRate,
        revenue,
      });
    }

    // Trier par taux de remplissage décroissant
    results.sort((a, b) => b.fillRate - a.fillRate);

    return res.json(results);
  } catch (error) {
    return next(error);
  }
});
