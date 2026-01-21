import { Ad, AdStatus, AffiliateOffer, GeneratedVariant, InventoryStat, NewsletterConfig, NewsletterPreviewItem, Pack, PromoCode, PromoType, Transaction, User, UserRole } from '../types';

// Mock Data Storage
let CURRENT_USER: User | null = null;
let LAST_CREATED_AD_ID: string | null = null;

// --- INITIAL DATA SEEDING ---

// Mock Users DB
const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Jean Dupont', email: 'jean@demo.com', role: UserRole.ADVERTISER, credits: 12, avatarInitials: 'JD', companyName: 'Dupont Solutions', status: 'ACTIVE', joinedDate: '12 Jan 2024', totalSpent: 1250 },
  { id: 'u2', name: 'Admin User', email: 'admin@demo.com', role: UserRole.ADMIN, credits: 999, avatarInitials: 'AD', companyName: 'Business 2.0 HQ', status: 'ACTIVE', joinedDate: '01 Jan 2023', totalSpent: 0 },
  { id: 'u3', name: 'Marie Curie', email: 'marie@science.com', role: UserRole.ADVERTISER, credits: 0, avatarInitials: 'MC', companyName: 'Radium Inc.', status: 'ACTIVE', joinedDate: '14 Fév 2024', totalSpent: 4500 },
  { id: 'u4', name: 'Spammer Ltd', email: 'spam@bad.com', role: UserRole.ADVERTISER, credits: 50, avatarInitials: 'SL', companyName: 'Spam Corp', status: 'BANNED', joinedDate: '20 Oct 2023', totalSpent: 49 },
  { id: 'u5', name: 'Lucas Scott', email: 'lucas@agency.com', role: UserRole.ADVERTISER, credits: 140, avatarInitials: 'LS', companyName: 'Scott Agency', status: 'ACTIVE', joinedDate: '05 Mar 2024', totalSpent: 8200 },
];

const MOCK_ADS: Ad[] = [
  {
    id: '1',
    title: 'Bureaux Chartrons',
    body: 'Bureaux rénovés, fibrés, prêts à l\'emploi. Idéal pour start-up.',
    department: '33 - Gironde',
    sector: 'Immobilier',
    status: AdStatus.PUBLISHED,
    clicks: 342,
    ctr: 5.2,
    date: '12 Fév. 2024',
    country: 'France',
    dailyClicks: [12, 15, 25, 45, 30, 55, 60],
    isPremium: true,
    userEmail: 'jean@demo.com'
  },
  {
    id: '2',
    title: 'Promo SaaS Compta',
    body: 'Automatisez votre comptabilité avec notre solution IA.',
    department: '75 - Paris',
    sector: 'Tech / Logiciel',
    status: AdStatus.SCHEDULED,
    clicks: 0,
    ctr: 0,
    date: '19 Fév. 2024',
    country: 'France',
    dailyClicks: [0, 0, 0, 0, 0, 0, 0],
    userEmail: 'jean@demo.com'
  },
  {
    id: '3',
    title: 'Nettoyage Industriel',
    body: 'Service de nettoyage écologique pour vos entrepôts.',
    department: '69 - Rhône',
    sector: 'Services',
    status: AdStatus.PENDING,
    clicks: 0,
    ctr: 0,
    date: 'En attente',
    country: 'France',
    dailyClicks: [0, 0, 0, 0, 0, 0, 0],
    userEmail: 'marie@science.com'
  },
  {
    id: '4',
    title: 'Investissement Crypto',
    body: 'Doublez vos revenus en 24h sans risque. Cliquez ici.',
    department: '13 - Bouches-du-Rhône',
    sector: 'Finance',
    status: AdStatus.PENDING,
    clicks: 0,
    ctr: 0,
    date: 'En attente',
    country: 'France',
    dailyClicks: [0, 0, 0, 0, 0, 0, 0],
    userEmail: 'spam@bad.com'
  }
];

const MOCK_TRANSACTIONS: Transaction[] = [
    { id: 'tx_1', userEmail: 'jean@demo.com', amount: 49, credits: 1, date: '12 Fév 2024', status: 'COMPLETED', packName: 'Pack Unité' },
    { id: 'tx_2', userEmail: 'jean@demo.com', amount: 196, credits: 5, date: '10 Fév 2024', status: 'COMPLETED', packName: 'Pack Business' },
    { id: 'tx_3', userEmail: 'marie@science.com', amount: 343, credits: 10, date: '14 Fév 2024', status: 'COMPLETED', packName: 'Pack Agence' },
    { id: 'tx_4', userEmail: 'spam@bad.com', amount: 49, credits: 1, date: '20 Oct 2023', status: 'REFUNDED', packName: 'Pack Unité' },
];

const MOCK_PACKS: Pack[] = [
    {
        id: 'pack_1',
        name: "À l'unité",
        description: "Pour un besoin ponctuel sans engagement.",
        price: 49,
        credits: 1,
        isPopular: false,
        features: ["1 Crédit d'annonce", "Ciblage 1 département", "Rédaction IA Standard"]
    },
    {
        id: 'pack_5',
        name: "Pack Business",
        description: "Idéal pour une campagne trimestrielle.",
        price: 196,
        credits: 5,
        isPopular: true,
        features: ["5 Crédits d'annonce", "Ciblage Multi-dept", "Analytics Pro", "Support Prioritaire"]
    },
    {
        id: 'pack_10',
        name: "Agence",
        description: "Volume élevé et gestion de compte.",
        price: 343,
        credits: 10,
        isPopular: false,
        features: ["10 Crédits d'annonce", "Account Manager dédié", "Accès API (Bêta)", "Rapports Marque Blanche"]
    }
];

const MOCK_PROMOS: PromoCode[] = [
    {
        id: 'promo_1',
        code: 'WELCOME20',
        type: PromoType.PERCENT,
        value: 20,
        maxUses: 100,
        currentUses: 12,
        active: true
    },
    {
        id: 'promo_2',
        code: 'BLACKFRIDAY',
        type: PromoType.FIXED,
        value: 50,
        currentUses: 0,
        expirationDate: '2024-11-30',
        active: false
    }
];

const MOCK_AFFILIATES: AffiliateOffer[] = [
    {
        id: 'aff_1',
        title: 'Banque Pro en Ligne',
        body: 'Ouvrez votre compte pro en 5 minutes. 80€ offerts à l\'ouverture.',
        ctaText: 'Profiter de l\'offre',
        targetUrl: 'https://bank.com',
        countries: ['France', 'Belgique'],
        active: true,
        priority: 1
    },
    {
        id: 'aff_2',
        title: 'Assurance RC Pro',
        body: 'Protégez votre activité à partir de 15€/mois. Devis immédiat.',
        ctaText: 'Voir les tarifs',
        targetUrl: 'https://assurance.com',
        countries: ['France'],
        active: true,
        priority: 2
    },
    {
        id: 'aff_3',
        title: 'Amazon Business',
        body: 'Créez un compte Amazon Business gratuit. Prix HT et livraison rapide.',
        ctaText: 'Créer un compte',
        targetUrl: 'https://amazon.com',
        countries: ['All'],
        active: true,
        priority: 3
    }
];

const MOCK_NEWSLETTER_CONFIGS: NewsletterConfig[] = [
    { country: 'France', frequency: 'WEEKLY', day: 'Lundi', time: '09:00', timezone: 'Europe/Paris', active: true },
    { country: 'Belgique', frequency: 'WEEKLY', day: 'Mardi', time: '10:00', timezone: 'Europe/Brussels', active: true },
    { country: 'Canada', frequency: 'MONTHLY', day: '1er Lundi', time: '09:00', timezone: 'America/Toronto', active: true },
    { country: 'Suisse', frequency: 'WEEKLY', day: 'Lundi', time: '08:00', timezone: 'Europe/Zurich', active: false },
];

export const mockAuthService = {
  login: async (email: string): Promise<User> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        let user = MOCK_USERS.find(u => u.email === email);
        if (!user) {
            // Create Guest/Demo user on fly if not exists
            user = {
                id: 'u_new_' + Math.random(),
                name: email.split('@')[0],
                email,
                role: email.includes('admin') ? UserRole.ADMIN : UserRole.ADVERTISER,
                credits: 0,
                avatarInitials: email.substring(0, 2).toUpperCase(),
                status: 'ACTIVE',
                joinedDate: new Date().toLocaleDateString(),
                totalSpent: 0
            };
            MOCK_USERS.push(user);
        }
        CURRENT_USER = user;
        resolve(user);
      }, 800);
    });
  },

  updateProfile: async (data: Partial<User>): Promise<User> => {
    return new Promise((resolve) => {
       setTimeout(() => {
         if (CURRENT_USER) {
            CURRENT_USER = { ...CURRENT_USER, ...data };
            // Update in DB
            const index = MOCK_USERS.findIndex(u => u.id === CURRENT_USER?.id);
            if(index !== -1) MOCK_USERS[index] = CURRENT_USER;
            resolve(CURRENT_USER);
         }
       }, 500);
    });
  },

  addCredits: async (amount: number): Promise<User> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        if (CURRENT_USER) {
          CURRENT_USER = { 
              ...CURRENT_USER, 
              credits: CURRENT_USER.credits + amount,
              totalSpent: (CURRENT_USER.totalSpent || 0) + (amount * 40)
          };
          // Update Global mock users
          const index = MOCK_USERS.findIndex(u => u.id === CURRENT_USER?.id);
          if(index !== -1) MOCK_USERS[index] = CURRENT_USER;

          // Simulate Transaction
          MOCK_TRANSACTIONS.unshift({
             id: 'tx_' + Math.random(),
             userEmail: CURRENT_USER.email,
             amount: amount * 40, // Fake calculation
             credits: amount,
             date: new Date().toLocaleDateString(),
             status: 'COMPLETED',
             packName: `Pack ${amount}`
          });
          resolve(CURRENT_USER);
        }
      }, 500);
    });
  },

  consumeCredit: async (): Promise<User> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (CURRENT_USER && CURRENT_USER.credits > 0) {
          CURRENT_USER = { ...CURRENT_USER, credits: CURRENT_USER.credits - 1 };
          resolve(CURRENT_USER);
        } else {
          reject(new Error("Crédits insuffisants"));
        }
      }, 500);
    });
  }
};

export const mockDataService = {
  getAds: async (): Promise<Ad[]> => {
    return new Promise((resolve) => setTimeout(() => resolve([...MOCK_ADS]), 500));
  },
  
  saveAd: async (ad: Partial<Ad>): Promise<Ad> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const newAd: Ad = {
          id: Math.random().toString(36).substr(2, 9),
          title: ad.title || 'Untitled',
          body: ad.body || '',
          department: ad.department || '33 - Gironde',
          sector: ad.sector || 'Divers',
          status: AdStatus.PENDING,
          clicks: 0,
          ctr: 0,
          date: new Date().toLocaleDateString(),
          country: 'France',
          dailyClicks: [0, 0, 0, 0, 0, 0, 0],
          isPremium: false,
          userEmail: CURRENT_USER?.email || 'unknown',
          ...ad
        };
        MOCK_ADS.unshift(newAd);
        LAST_CREATED_AD_ID = newAd.id;
        resolve(newAd);
      }, 1000);
    });
  },

  upgradeAdToPremium: async (): Promise<void> => {
     return new Promise((resolve) => {
        setTimeout(() => {
            if (LAST_CREATED_AD_ID) {
                const ad = MOCK_ADS.find(a => a.id === LAST_CREATED_AD_ID);
                if (ad) ad.isPremium = true;
            }
            resolve();
        }, 800);
     });
  },

  deleteAd: async (id: string): Promise<void> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const index = MOCK_ADS.findIndex(a => a.id === id);
        if (index > -1) {
          MOCK_ADS.splice(index, 1);
        }
        resolve();
      }, 800);
    });
  },

  // --- ADMIN METHODS ---

  getAllUsers: async (): Promise<User[]> => {
    return new Promise(resolve => setTimeout(() => resolve([...MOCK_USERS]), 600));
  },
  
  getTopClients: async (): Promise<User[]> => {
     return new Promise(resolve => {
         setTimeout(() => {
             const sorted = [...MOCK_USERS]
                 .filter(u => u.role !== UserRole.ADMIN)
                 .sort((a, b) => (b.totalSpent || 0) - (a.totalSpent || 0))
                 .slice(0, 5);
             resolve(sorted);
         }, 500);
     });
  },

  getAllTransactions: async (): Promise<Transaction[]> => {
     return new Promise(resolve => setTimeout(() => resolve([...MOCK_TRANSACTIONS]), 600));
  },

  getUserTransactions: async (email: string): Promise<Transaction[]> => {
     return new Promise(resolve => {
         setTimeout(() => {
             resolve(MOCK_TRANSACTIONS.filter(t => t.userEmail === email));
         }, 600);
     });
  },

  getInventoryStats: async (period: 'next_week' | 'next_month' = 'next_week'): Promise<InventoryStat[]> => {
     return new Promise(resolve => {
        setTimeout(() => {
            const depts = [
                { code: '75', name: 'Paris', cap: 200, booked: 185 },
                { code: '92', name: 'Hauts-de-Seine', cap: 150, booked: 120 },
                { code: '69', name: 'Rhône', cap: 120, booked: 98 },
                { code: '33', name: 'Gironde', cap: 100, booked: 75 },
                { code: '59', name: 'Nord', cap: 100, booked: 60 },
                { code: '13', name: 'Bouches-du-Rhône', cap: 110, booked: 55 },
                { code: '44', name: 'Loire-Atlantique', cap: 80, booked: 40 },
                { code: '31', name: 'Haute-Garonne', cap: 90, booked: 35 },
                { code: '06', name: 'Alpes-Maritimes', cap: 70, booked: 20 },
                { code: '23', name: 'Creuse', cap: 20, booked: 1 },
                { code: '48', name: 'Lozère', cap: 15, booked: 0 },
            ];
            
            const stats = depts.map(d => {
                const variation = period === 'next_month' ? 0.5 : 1; 
                const booked = Math.floor(d.booked * variation);
                return {
                    departmentCode: d.code,
                    departmentName: d.name,
                    capacity: d.cap,
                    booked: booked,
                    fillRate: Math.round((booked / d.cap) * 100),
                    revenue: booked * 49 
                };
            });
            resolve(stats.sort((a, b) => b.fillRate - a.fillRate));
        }, 800);
     });
  },

  updateAdStatus: async (adId: string, status: AdStatus): Promise<void> => {
     return new Promise(resolve => {
        setTimeout(() => {
            const ad = MOCK_ADS.find(a => a.id === adId);
            if (ad) ad.status = status;
            resolve();
        }, 500);
     });
  },

  updateUserStatus: async (userId: string, status: 'ACTIVE' | 'BANNED'): Promise<void> => {
    return new Promise(resolve => {
        setTimeout(() => {
            const user = MOCK_USERS.find(u => u.id === userId);
            if (user) user.status = status;
            resolve();
        }, 500);
     });
  },
  
  adminAddCredits: async (userId: string, amount: number): Promise<void> => {
     return new Promise(resolve => {
        setTimeout(() => {
             const user = MOCK_USERS.find(u => u.id === userId);
             if (user) user.credits += amount;
             resolve();
        }, 500);
     });
  },

  // --- OFFERS & PROMOS METHODS ---

  getPacks: async (): Promise<Pack[]> => {
      return new Promise(resolve => setTimeout(() => resolve([...MOCK_PACKS]), 500));
  },

  savePack: async (pack: Pack): Promise<void> => {
      return new Promise(resolve => {
          setTimeout(() => {
              const index = MOCK_PACKS.findIndex(p => p.id === pack.id);
              if (index >= 0) {
                  MOCK_PACKS[index] = pack;
              } else {
                  MOCK_PACKS.push(pack);
              }
              resolve();
          }, 600);
      });
  },

  deletePack: async (id: string): Promise<void> => {
      return new Promise(resolve => {
          setTimeout(() => {
              const index = MOCK_PACKS.findIndex(p => p.id === id);
              if (index > -1) MOCK_PACKS.splice(index, 1);
              resolve();
          }, 600);
      });
  },

  getPromos: async (): Promise<PromoCode[]> => {
      return new Promise(resolve => setTimeout(() => resolve([...MOCK_PROMOS]), 500));
  },

  savePromo: async (promo: PromoCode): Promise<void> => {
      return new Promise(resolve => {
          setTimeout(() => {
              const index = MOCK_PROMOS.findIndex(p => p.id === promo.id);
              if (index >= 0) {
                  MOCK_PROMOS[index] = promo;
              } else {
                  MOCK_PROMOS.push(promo);
              }
              resolve();
          }, 600);
      });
  },

  deletePromo: async (id: string): Promise<void> => {
      return new Promise(resolve => {
          setTimeout(() => {
              const index = MOCK_PROMOS.findIndex(p => p.id === id);
              if (index > -1) MOCK_PROMOS.splice(index, 1);
              resolve();
          }, 600);
      });
  },
  
  verifyPromo: async (code: string): Promise<PromoCode | null> => {
      return new Promise(resolve => {
          setTimeout(() => {
            const promo = MOCK_PROMOS.find(p => p.code === code && p.active);
            if (!promo) return resolve(null);
            
            // Check expiry
            if (promo.expirationDate && new Date(promo.expirationDate) < new Date()) return resolve(null);
            
            // Check usage limit
            if (promo.maxUses && promo.currentUses >= promo.maxUses) return resolve(null);
            
            resolve(promo);
          }, 800);
      });
  },

  // --- NEWSLETTER & AFFILIATION METHODS ---

  getNewsletterConfigs: async (): Promise<NewsletterConfig[]> => {
      return new Promise(resolve => setTimeout(() => resolve([...MOCK_NEWSLETTER_CONFIGS]), 500));
  },

  updateNewsletterConfig: async (config: NewsletterConfig): Promise<void> => {
      return new Promise(resolve => {
          setTimeout(() => {
              const index = MOCK_NEWSLETTER_CONFIGS.findIndex(c => c.country === config.country);
              if (index >= 0) MOCK_NEWSLETTER_CONFIGS[index] = config;
              resolve();
          }, 500);
      });
  },

  getAffiliates: async (): Promise<AffiliateOffer[]> => {
      return new Promise(resolve => setTimeout(() => resolve([...MOCK_AFFILIATES]), 500));
  },

  saveAffiliate: async (offer: AffiliateOffer): Promise<void> => {
      return new Promise(resolve => {
          setTimeout(() => {
              const index = MOCK_AFFILIATES.findIndex(a => a.id === offer.id);
              if (index >= 0) {
                MOCK_AFFILIATES[index] = offer;
              } else {
                MOCK_AFFILIATES.push(offer);
              }
              resolve();
          }, 500);
      });
  },

  deleteAffiliate: async (id: string): Promise<void> => {
      return new Promise(resolve => {
          setTimeout(() => {
             const index = MOCK_AFFILIATES.findIndex(a => a.id === id);
             if (index >= 0) MOCK_AFFILIATES.splice(index, 1);
             resolve();
          }, 500);
      });
  },

  // THE SMART GENERATOR
  getNewsletterPreview: async (departmentCode: string, country: string): Promise<NewsletterPreviewItem[]> => {
      return new Promise(resolve => {
          setTimeout(() => {
              const MAX_SLOTS = 5;

              // 1. Fetch Client Ads (Real bookings)
              // In real app, filter by date/status too
              const clientAds = MOCK_ADS.filter(ad => 
                  (ad.department.startsWith(departmentCode) || ad.department.includes(departmentCode)) && 
                  (ad.country === country || !ad.country) && // Handle legacy data without country
                  (ad.status === AdStatus.PUBLISHED || ad.status === AdStatus.SCHEDULED)
              ).slice(0, MAX_SLOTS);

              const items: NewsletterPreviewItem[] = clientAds.map(ad => ({ type: 'CLIENT', data: ad }));

              // 2. Fill gaps with Affiliates
              const slotsNeeded = MAX_SLOTS - clientAds.length;
              if (slotsNeeded > 0) {
                  const affiliates = MOCK_AFFILIATES
                      .filter(aff => aff.active && (aff.countries.includes('All') || aff.countries.includes(country)))
                      .sort((a, b) => a.priority - b.priority)
                      .slice(0, slotsNeeded);
                  
                  affiliates.forEach(aff => {
                      items.push({ type: 'AFFILIATE', data: aff });
                  });
              }

              resolve(items);
          }, 1000);
      });
  },

  requestNotificationPermission: async () => {
    if (!('Notification' in window)) return false;
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  },

  sendNotification: (title: string, body: string) => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: 'https://cdn-icons-png.flaticon.com/512/190/190411.png',
        silent: false
      });
    }
  }
};

export const mockAIService = {
  generateVariants: async (sector: string, dept: string): Promise<GeneratedVariant[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([
          {
            title: `Leader du ${sector} en ${dept} ?`,
            body: "Démarquez-vous de la concurrence avec notre solution premium. Visibilité garantie auprès de 5000 décideurs locaux.",
            cta: "Découvrir l'offre"
          },
          {
            title: "Opportunité exclusive B2B",
            body: `Nous aidons les entreprises du secteur ${sector} à doubler leur CA. Profitez d'un audit gratuit dès aujourd'hui.`,
            cta: "Réserver mon audit"
          },
          {
            title: `Urgent : Recherche partenaires ${sector}`,
            body: "Notre réseau s'agrandit dans votre département. Rejoignez l'aventure et accédez à des leads qualifiés.",
            cta: "Rejoindre le réseau"
          }
        ]);
      }, 1500);
    });
  }
};