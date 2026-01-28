import { prisma } from '../db/prisma.js';

export type Department = { code: string; name: string };

const FRENCH_DEPARTMENTS: Record<string, string> = {
  '01': 'Ain',
  '02': 'Aisne',
  '03': 'Allier',
  '04': 'Alpes-de-Haute-Provence',
  '05': 'Hautes-Alpes',
  '06': 'Alpes-Maritimes',
  '07': 'Ardèche',
  '08': 'Ardennes',
  '09': 'Ariège',
  '10': 'Aube',
  '11': 'Aude',
  '12': 'Aveyron',
  '13': 'Bouches-du-Rhône',
  '14': 'Calvados',
  '15': 'Cantal',
  '16': 'Charente',
  '17': 'Charente-Maritime',
  '18': 'Cher',
  '19': 'Corrèze',
  '2A': 'Corse-du-Sud',
  '2B': 'Haute-Corse',
  '21': "Côte-d'Or",
  '22': "Côtes-d'Armor",
  '23': 'Creuse',
  '24': 'Dordogne',
  '25': 'Doubs',
  '26': 'Drôme',
  '27': 'Eure',
  '28': 'Eure-et-Loir',
  '29': 'Finistère',
  '30': 'Gard',
  '31': 'Haute-Garonne',
  '32': 'Gers',
  '33': 'Gironde',
  '34': 'Hérault',
  '35': 'Ille-et-Vilaine',
  '36': 'Indre',
  '37': 'Indre-et-Loire',
  '38': 'Isère',
  '39': 'Jura',
  '40': 'Landes',
  '41': 'Loir-et-Cher',
  '42': 'Loire',
  '43': 'Haute-Loire',
  '44': 'Loire-Atlantique',
  '45': 'Loiret',
  '46': 'Lot',
  '47': 'Lot-et-Garonne',
  '48': 'Lozère',
  '49': 'Maine-et-Loire',
  '50': 'Manche',
  '51': 'Marne',
  '52': 'Haute-Marne',
  '53': 'Mayenne',
  '54': 'Meurthe-et-Moselle',
  '55': 'Meuse',
  '56': 'Morbihan',
  '57': 'Moselle',
  '58': 'Nièvre',
  '59': 'Nord',
  '60': 'Oise',
  '61': 'Orne',
  '62': 'Pas-de-Calais',
  '63': 'Puy-de-Dôme',
  '64': 'Pyrénées-Atlantiques',
  '65': 'Hautes-Pyrénées',
  '66': 'Pyrénées-Orientales',
  '67': 'Bas-Rhin',
  '68': 'Haut-Rhin',
  '69': 'Rhône',
  '70': 'Haute-Saône',
  '71': 'Saône-et-Loire',
  '72': 'Sarthe',
  '73': 'Savoie',
  '74': 'Haute-Savoie',
  '75': 'Paris',
  '76': 'Seine-Maritime',
  '77': 'Seine-et-Marne',
  '78': 'Yvelines',
  '79': 'Deux-Sèvres',
  '80': 'Somme',
  '81': 'Tarn',
  '82': 'Tarn-et-Garonne',
  '83': 'Var',
  '84': 'Vaucluse',
  '85': 'Vendée',
  '86': 'Vienne',
  '87': 'Haute-Vienne',
  '88': 'Vosges',
  '89': 'Yonne',
  '90': 'Territoire de Belfort',
  '91': 'Essonne',
  '92': 'Hauts-de-Seine',
  '93': 'Seine-Saint-Denis',
  '94': 'Val-de-Marne',
  '95': "Val-d'Oise",
  '971': 'Guadeloupe',
  '972': 'Martinique',
  '973': 'Guyane',
  '974': 'La Réunion',
  '976': 'Mayotte',
};

export const getDepartmentsForCountry = (countryCode: string): Department[] => {
  switch (countryCode) {
    case 'FR':
      return Object.entries(FRENCH_DEPARTMENTS).map(([code, name]) => ({ code, name }));
    // Ajouter d'autres pays ici
    // case 'BE':
    //   return BELGIAN_PROVINCES;
    // case 'CH':
    //   return SWISS_CANTONS;
    default:
      return [];
  }
};

type AffiliateOfferSelection = {
  id: string;
  priority: number;
  rotationEnabled: boolean;
  servedCount: number;
  lastServedAt: Date | null;
  createdAt: Date;
  countries: string[];
  departments: string[];
};

const matchesDepartment = (offer: AffiliateOfferSelection, departmentCode: string) => {
  if (!offer.departments || offer.departments.length === 0) return true;
  if (offer.departments.includes('All')) return true;
  return offer.departments.includes(departmentCode);
};

const matchesCountry = (offer: AffiliateOfferSelection, country: string) => {
  if (!offer.countries || offer.countries.length === 0) return true;
  if (offer.countries.includes('All')) return true;
  return offer.countries.includes(country);
};

const sortAffiliates = (a: AffiliateOfferSelection, b: AffiliateOfferSelection) => {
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
};

export const selectAffiliateOffers = async (
  country: string,
  departmentCode: string,
  limit: number,
  updateUsage: boolean,
) => {
  if (limit <= 0) return [];
  const offers = await prisma.affiliateOffer.findMany({
    where: { active: true },
  });
  const filtered = offers
    .filter((offer) => matchesCountry(offer as AffiliateOfferSelection, country))
    .filter((offer) => matchesDepartment(offer as AffiliateOfferSelection, departmentCode));
  const selected = filtered.sort(sortAffiliates).slice(0, limit);
  if (updateUsage && selected.length > 0) {
    const now = new Date();
    await prisma.$transaction(
      selected.map((offer) =>
        prisma.affiliateOffer.update({
          where: { id: offer.id },
          data: { servedCount: { increment: 1 }, lastServedAt: now },
        }),
      ),
    );
  }
  return selected;
};

/**
 * Vérifie si une annonce est active selon ses dates de début et de fin
 * @param ad - Annonce avec startDate et endDate optionnels
 * @returns true si l'annonce est active à la date actuelle
 */
export const isAdActive = (ad: { startDate?: Date | null; endDate?: Date | null }): boolean => {
  const now = new Date();

  // Pas de dates = toujours active (annonce permanente)
  if (!ad.startDate && !ad.endDate) return true;

  // Vérifier startDate: si défini, il doit être dans le passé
  if (ad.startDate && ad.startDate > now) return false; // Pas encore active

  // Vérifier endDate: si défini, il doit être dans le futur
  if (ad.endDate && ad.endDate < now) return false; // Expirée

  return true;
};
