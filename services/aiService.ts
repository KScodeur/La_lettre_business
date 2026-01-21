import { GeneratedVariant } from "../types";

export const aiService = {
  generateVariants: async (sector: string, dept: string): Promise<GeneratedVariant[]> => {
    return [
      {
        title: `Leader du ${sector} en ${dept} ?`,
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
  },
};
