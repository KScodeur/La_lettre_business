import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAdmin, requireAdminImport, requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";
import multer from "multer";
import csvParser from "csv-parser";
import { Readable } from "stream";

export const affiliatesRouter = Router();

const affiliateSchema = z.object({
  title: z.string().min(3),
  body: z.string().min(10),
  ctaText: z.string().min(2),
  targetUrl: z.string().url(),
  imageUrl: z.string().url().optional(),
  countries: z.array(z.string().min(2)),
  departments: z.array(z.string().min(2)).optional(),
  active: z.boolean().optional(),
  priority: z.number().int().min(1).max(10).optional(),
  rotationEnabled: z.boolean().optional(),
});

affiliatesRouter.get("/", async (_req, res, next) => {
  try {
    const offers = await prisma.affiliateOffer.findMany({ orderBy: { priority: "asc" } });
    return res.json(offers);
  } catch (error) {
    return next(error);
  }
});

affiliatesRouter.get("/:id", async (req, res, next) => {
  try {
    const offer = await prisma.affiliateOffer.findUnique({
      where: { id: req.params.id },
    });
    if (!offer) {
      return res.status(404).json({ message: "Affiliate offer not found" });
    }
    return res.json(offer);
  } catch (error) {
    return next(error);
  }
});

affiliatesRouter.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = affiliateSchema.parse(req.body);
    const offer = await prisma.affiliateOffer.create({
      data: {
        ...payload,
        departments: payload.departments?.length ? payload.departments : ["All"],
        rotationEnabled: payload.rotationEnabled ?? true,
      },
    });
    return res.status(201).json(offer);
  } catch (error) {
    return next(error);
  }
});

affiliatesRouter.patch("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const payload = affiliateSchema.partial().parse(req.body);
    const nextDepartments =
      payload.departments && payload.departments.length > 0 ? payload.departments : undefined;
    const offer = await prisma.affiliateOffer.update({
      where: { id: req.params.id },
      data: {
        ...payload,
        departments: nextDepartments,
      },
    });
    return res.json(offer);
  } catch (error) {
    return next(error);
  }
});

affiliatesRouter.delete("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.affiliateOffer.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

// Configuration de l'upload CSV
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' ||
        file.mimetype === 'application/csv' ||
        file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Seuls les fichiers CSV sont autorises'));
    }
  }
});

// Schema de validation pour une ligne CSV
const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const csvRowSchema = z.object({
  title: z.string().min(3).max(200),
  body: z.string().min(10).max(2000),
  cta: z.preprocess(emptyToUndefined, z.string().min(2).max(50).default("En savoir plus")),
  url: z.string().url(),
  image: z.preprocess(emptyToUndefined, z.string().url().optional()),
  countries: z.preprocess(emptyToUndefined, z.string().default("All")),
  departments: z.preprocess(emptyToUndefined, z.string().default("All")),
  priority: z.preprocess(emptyToUndefined, z.string().default("5")).transform((val) => {
    const parsed = parseInt(val, 10);
    if (isNaN(parsed)) return 5;
    return Math.max(1, Math.min(10, parsed));
  }),
  active: z.preprocess(emptyToUndefined, z.string().default("true")).transform((val) => val.toLowerCase() === 'true'),
  rotation: z.preprocess(emptyToUndefined, z.string().default("true")).transform((val) => val.toLowerCase() !== 'false'),
});

// Import CSV
affiliatesRouter.post("/import/csv", requireAdminImport, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Aucun fichier fourni" });
    }

    const results: any[] = [];
    const errors: { row: number; error: string; data: any }[] = [];

    // Parser le CSV
    const buffer = req.file.buffer;
    const csvText = buffer.toString("utf-8");
    const headerLine = csvText.split(/\r?\n/, 1)[0] ?? "";
    const commaCount = (headerLine.match(/,/g) || []).length;
    const semicolonCount = (headerLine.match(/;/g) || []).length;
    const separator = semicolonCount > commaCount ? ";" : ",";
    const stream = Readable.from(csvText);

    await new Promise<void>((resolve, reject) => {
      stream
        .pipe(csvParser({ separator, skipLines: 0 }))
        .on('data', (data) => results.push(data))
        .on('end', () => resolve())
        .on('error', (error) =>
          reject(new ApiError(400, "Fichier CSV invalide", { error: error.message }))
        );
    });

    if (results.length === 0) {
      return res.status(400).json({ error: "Le fichier CSV est vide" });
    }

    // Valider et créer les affiliations
    const created = [];

    for (let i = 0; i < results.length; i++) {
      const row = results[i];
      try {
        // Nettoyer les valeurs
        const cleanRow: Record<string, string> = {};
        for (const [key, value] of Object.entries(row)) {
          cleanRow[key.trim()] = String(value).trim();
        }

        const validated = csvRowSchema.parse(cleanRow);

        // Parser les pays et départements
        const splitList = (value: string) =>
          value.split(/[,;|]/).map(s => s.trim()).filter(Boolean);
        const countries = validated.countries === 'All'
          ? ['All']
          : splitList(validated.countries);
        const departments = validated.departments === 'All'
          ? ['All']
          : splitList(validated.departments);

        const offer = await prisma.affiliateOffer.create({
          data: {
            title: validated.title,
            body: validated.body,
            ctaText: validated.cta,
            targetUrl: validated.url,
            imageUrl: validated.image,
            countries: countries.length > 0 ? countries : ['All'],
            departments: departments.length > 0 ? departments : ['All'],
            priority: validated.priority,
            active: validated.active,
            rotationEnabled: validated.rotation,
          },
        });
        created.push(offer);
      } catch (error) {
        if (error instanceof z.ZodError) {
          errors.push({
            row: i + 1,
            error: error.issues.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', '),
            data: row,
          });
        } else {
          errors.push({
            row: i + 1,
            error: error instanceof Error ? error.message : 'Erreur inconnue',
            data: row,
          });
        }
      }
    }

    return res.status(200).json({
      success: true,
      total: results.length,
      created: created.length,
      skipped: errors.length,
      offers: created,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    return next(error);
  }
});
