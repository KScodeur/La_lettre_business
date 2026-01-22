import { Router } from "express";
import { z } from "zod";
import { config } from "../config.js";
import { requireAuth } from "../middleware/auth.js";

export const aiRouter = Router();

const aiSchema = z.object({
  sector: z.string().min(2),
  department: z.string().min(2),
});

const fallbackVariants = (sector: string, department: string) => [
  {
    title: `Leader du ${sector} en ${department} ?`,
    body: "Démarquez-vous de la concurrence avec une offre claire et locale.",
    cta: "Découvrir l'offre",
  },
  {
    title: "Opportunité exclusive B2B",
    body: `Attirez plus de clients dans le secteur ${sector} dès aujourd'hui.`,
    cta: "Réserver un audit",
  },
  {
    title: `Urgent : recherche partenaires ${sector}`,
    body: "Rejoignez notre réseau et augmentez votre visibilité locale.",
    cta: "Rejoindre le réseau",
  },
];

aiRouter.post("/generate", requireAuth, async (req, res, next) => {
  try {
    const payload = aiSchema.parse(req.body);
    if (!config.GEMINI_API_KEY) {
      return res.json(fallbackVariants(payload.sector, payload.department));
    }

    const prompt = `Génère 3 variantes d'annonces B2B en français pour le secteur ${payload.sector} dans le département ${payload.department}. Format JSON: [{title,body,cta}].`;
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${config.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
      },
    );
    if (!response.ok) {
      return res.json(fallbackVariants(payload.sector, payload.department));
    }
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined;
    if (!text) {
      return res.json(fallbackVariants(payload.sector, payload.department));
    }

    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return res.json(parsed);
      }
    } catch {
      return res.json(fallbackVariants(payload.sector, payload.department));
    }

    return res.json(fallbackVariants(payload.sector, payload.department));
  } catch (error) {
    return next(error);
  }
});
