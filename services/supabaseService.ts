import { supabase, Tables, Insert, Update } from '../lib/supabase/client';
import { User, Ad, Pack, PromoCode, AffiliateOffer, NewsletterConfig, NewsletterTemplate } from '../types';

// Types de base de données Supabase
type DBUser = Tables['users']['Row'];
type DBAd = Tables['ads']['Row'];
type DBPack = Tables['packs']['Row'];
type DBPromoCode = Tables['promo_codes']['Row'];
type DBTransaction = Tables['transactions']['Row'];
type DBAffiliateOffer = Tables['affiliate_offers']['Row'];
type DBNewsletterConfig = Tables['newsletter_configs']['Row'];
type DBNewsletterTemplate = Tables['newsletter_templates']['Row'];

// Convertisseurs de types
const dbToUser = (dbUser: DBUser): User => ({
  id: dbUser.id,
  email: dbUser.email,
  name: dbUser.name,
  role: dbUser.role as any,
  credits: dbUser.credits,
  avatarInitials: dbUser.avatar_initials,
  companyName: dbUser.company_name,
  vatNumber: dbUser.vat_number,
  siret: dbUser.siret,
  address: dbUser.address,
  status: dbUser.status as any,
  joinedDate: dbUser.created_at,
});

const userToDb = (user: Partial<User>): Partial<DBUser> => ({
  name: user.name,
  email: user.email,
  role: user.role,
  credits: user.credits,
  avatar_initials: user.avatarInitials,
  company_name: user.companyName,
  vat_number: user.vatNumber,
  siret: user.siret,
  address: user.address,
  status: user.status,
});

const dbToAd = (dbAd: DBAd): Ad => ({
  id: dbAd.id,
  title: dbAd.title,
  body: dbAd.body,
  department: dbAd.department,
  sector: dbAd.sector,
  price: dbAd.price,
  status: dbAd.status as any,
  clicks: dbAd.clicks,
  ctr: dbAd.ctr,
  createdAt: dbAd.created_at,
  updatedAt: dbAd.updated_at,
  imageUrl: dbAd.image_url,
  ctaText: dbAd.cta_text,
  country: dbAd.country,
  isPremium: dbAd.is_premium,
  targetUrl: dbAd.target_url,
  startDate: dbAd.start_date,
  endDate: dbAd.end_date,
});

const adToDb = (ad: Partial<Ad>): Partial<DBAd> => ({
  title: ad.title,
  body: ad.body,
  department: ad.department,
  sector: ad.sector,
  price: ad.price,
  status: ad.status,
  clicks: ad.clicks,
  ctr: ad.ctr,
  image_url: ad.imageUrl,
  cta_text: ad.ctaText,
  country: ad.country,
  is_premium: ad.isPremium,
  target_url: ad.targetUrl,
  start_date: ad.startDate,
  end_date: ad.endDate,
});

const dbToPack = (dbPack: DBPack): Pack => ({
  id: dbPack.id,
  name: dbPack.name,
  description: dbPack.description,
  price: dbPack.price,
  credits: dbPack.credits,
  isPopular: dbPack.is_popular,
  features: dbPack.features,
});

const dbToPromoCode = (dbPromo: DBPromoCode): PromoCode => ({
  id: dbPromo.id,
  code: dbPromo.code,
  type: dbPromo.type as any,
  value: dbPromo.value,
  maxUses: dbPromo.max_uses,
  currentUses: dbPromo.current_uses,
  expirationDate: dbPromo.expiration_date,
  active: dbPromo.active,
});

const dbToAffiliateOffer = (dbOffer: DBAffiliateOffer): AffiliateOffer => ({
  id: dbOffer.id,
  title: dbOffer.title,
  body: dbOffer.body,
  ctaText: dbOffer.cta_text,
  targetUrl: dbOffer.target_url,
  imageUrl: dbOffer.image_url,
  countries: dbOffer.countries,
  departments: dbOffer.departments,
  active: dbOffer.active,
  priority: dbOffer.priority,
  rotationEnabled: dbOffer.rotation_enabled,
  servedCount: dbOffer.served_count,
  lastServedAt: dbOffer.last_served_at,
});

const dbToNewsletterConfig = (dbConfig: DBNewsletterConfig): NewsletterConfig => ({
  country: dbConfig.country,
  frequency: dbConfig.frequency as any,
  day: dbConfig.day,
  time: dbConfig.time,
  timezone: dbConfig.timezone,
  active: dbConfig.active,
});

const dbToNewsletterTemplate = (dbTemplate: DBNewsletterTemplate): NewsletterTemplate => ({
  id: dbTemplate.id,
  name: dbTemplate.name,
  slug: dbTemplate.slug,
  description: dbTemplate.description,
  html: dbTemplate.html,
  text: dbTemplate.text,
  variables: dbTemplate.variables,
  isActive: dbTemplate.is_active,
  version: dbTemplate.version,
  createdAt: dbTemplate.created_at,
  updatedAt: dbTemplate.updated_at,
});

// Gestion des erreurs
class SupabaseError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'SupabaseError';
  }
}

const handleSupabaseError = (error: any) => {
  console.error('Erreur Supabase:', error);
  throw new SupabaseError(error.message || 'Une erreur est survenue', error.code);
};

// Service Supabase
export const supabaseService = {
  // --- Authentification ---
  auth: {
    signIn: async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) handleSupabaseError(error);

      // Récupérer les données utilisateur de la table users
      if (data.user) {
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('email', email)
          .single();

        if (userError) handleSupabaseError(userError);
        return dbToUser(userData!);
      }

      throw new Error('Utilisateur non trouvé');
    },

    signUp: async (email: string, password: string, name: string) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) handleSupabaseError(error);

      // Créer l'entrée dans la table users
      if (data.user) {
        const avatarInitials = name
          .split(' ')
          .map(n => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);

        const { data: userData, error: userError } = await supabase
          .from('users')
          .insert({
            id: data.user.id,
            email,
            name,
            avatar_initials: avatarInitials,
            role: 'ADVERTISER',
            credits: 0,
            status: 'ACTIVE',
          })
          .select('*')
          .single();

        if (userError) handleSupabaseError(userError);
        return dbToUser(userData!);
      }

      throw new Error('Impossible de créer l\'utilisateur');
    },

    signOut: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) handleSupabaseError(error);
    },

    getCurrentUser: async () => {
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error) handleSupabaseError(error);
      if (!user) throw new Error('Non authentifié');

      // Récupérer les données utilisateur complètes
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (userError) handleSupabaseError(userError);
      return dbToUser(userData!);
    },
  },

  // --- Utilisateurs ---
  users: {
    getMe: async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error('Non authentifié');

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) handleSupabaseError(error);
      return dbToUser(data!);
    },

    updateMe: async (payload: Partial<User>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data, error } = await supabase
        .from('users')
        .update(userToDb(payload))
        .eq('id', user.id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToUser(data!);
    },

    list: async () => {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) handleSupabaseError(error);
      return data!.map(dbToUser);
    },

    updateStatus: async (id: string, status: 'ACTIVE' | 'BANNED') => {
      const { data, error } = await supabase
        .from('users')
        .update({ status })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToUser(data!);
    },

    updateCredits: async (id: string, amount: number) => {
      const { data, error } = await supabase
        .from('users')
        .update({ credits: supabase.raw(`credits + ${amount}`) })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToUser(data!);
    },
  },

  // --- Annonces ---
  ads: {
    list: async (userId?: string) => {
      let query = supabase
        .from('ads')
        .select('*')
        .order('created_at', { ascending: false });

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error } = await query;

      if (error) handleSupabaseError(error);
      return data!.map(dbToAd);
    },

    getById: async (id: string) => {
      const { data, error } = await supabase
        .from('ads')
        .select('*')
        .eq('id', id)
        .single();

      if (error) handleSupabaseError(error);
      return dbToAd(data!);
    },

    create: async (userId: string, payload: Partial<Ad>) => {
      const { data, error } = await supabase
        .from('ads')
        .insert({
          ...adToDb(payload),
          user_id: userId,
          status: 'DRAFT',
          clicks: 0,
          ctr: 0,
        })
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToAd(data!);
    },

    update: async (id: string, payload: Partial<Ad>) => {
      const { data, error } = await supabase
        .from('ads')
        .update(adToDb(payload))
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToAd(data!);
    },

    delete: async (id: string) => {
      const { error } = await supabase
        .from('ads')
        .delete()
        .eq('id', id);

      if (error) handleSupabaseError(error);
    },

    updateStatus: async (id: string, status: string) => {
      return supabaseService.ads.update(id, { status: status as any });
    },

    incrementClicks: async (id: string) => {
      const { data, error } = await supabase
        .from('ads')
        .update({
          clicks: supabase.raw('clicks + 1'),
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToAd(data!);
    },
  },

  // --- Packs ---
  packs: {
    list: async () => {
      const { data, error } = await supabase
        .from('packs')
        .select('*')
        .order('price', { ascending: true });

      if (error) handleSupabaseError(error);
      return data!.map(dbToPack);
    },

    getById: async (id: string) => {
      const { data, error } = await supabase
        .from('packs')
        .select('*')
        .eq('id', id)
        .single();

      if (error) handleSupabaseError(error);
      return dbToPack(data!);
    },
  },

  // --- Codes promo ---
  promos: {
    list: async () => {
      const { data, error } = await supabase
        .from('promo_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) handleSupabaseError(error);
      return data!.map(dbToPromoCode);
    },

    verify: async (code: string) => {
      const { data, error } = await supabase
        .from('promo_codes')
        .select('*')
        .eq('code', code)
        .eq('active', true)
        .or('expiration_date.is.null,expiration_date.gte.now()')
        .single();

      if (error || !data) throw new Error('Code promo invalide ou expiré');

      const promo = dbToPromoCode(data);

      // Vérifier le nombre d'utilisations
      if (promo.maxUses && promo.currentUses >= promo.maxUses) {
        throw new Error('Code promo épuisé');
      }

      return promo;
    },

    create: async (payload: PromoCode) => {
      const { data, error } = await supabase
        .from('promo_codes')
        .insert({
          code: payload.code,
          type: payload.type,
          value: payload.value,
          max_uses: payload.maxUses,
          current_uses: 0,
          expiration_date: payload.expirationDate,
          active: payload.active,
        })
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToPromoCode(data!);
    },

    update: async (id: string, payload: Partial<PromoCode>) => {
      const { data, error } = await supabase
        .from('promo_codes')
        .update({
          type: payload.type,
          value: payload.value,
          max_uses: payload.maxUses,
          expiration_date: payload.expirationDate,
          active: payload.active,
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToPromoCode(data!);
    },

    delete: async (id: string) => {
      const { error } = await supabase
        .from('promo_codes')
        .delete()
        .eq('id', id);

      if (error) handleSupabaseError(error);
    },

    incrementUsage: async (id: string) => {
      const { data, error } = await supabase
        .from('promo_codes')
        .update({ current_uses: supabase.raw('current_uses + 1') })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToPromoCode(data!);
    },
  },

  // --- Offres affiliées ---
  affiliates: {
    list: async () => {
      const { data, error } = await supabase
        .from('affiliate_offers')
        .select('*')
        .order('priority', { ascending: true });

      if (error) handleSupabaseError(error);
      return data!.map(dbToAffiliateOffer);
    },

    create: async (payload: AffiliateOffer) => {
      const { data, error } = await supabase
        .from('affiliate_offers')
        .insert({
          title: payload.title,
          body: payload.body,
          cta_text: payload.ctaText,
          target_url: payload.targetUrl,
          image_url: payload.imageUrl,
          countries: payload.countries,
          departments: payload.departments,
          active: payload.active,
          priority: payload.priority,
          rotation_enabled: payload.rotationEnabled,
        })
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToAffiliateOffer(data!);
    },

    update: async (id: string, payload: Partial<AffiliateOffer>) => {
      const { data, error } = await supabase
        .from('affiliate_offers')
        .update({
          title: payload.title,
          body: payload.body,
          cta_text: payload.ctaText,
          target_url: payload.targetUrl,
          image_url: payload.imageUrl,
          countries: payload.countries,
          departments: payload.departments,
          active: payload.active,
          priority: payload.priority,
          rotation_enabled: payload.rotationEnabled,
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToAffiliateOffer(data!);
    },

    delete: async (id: string) => {
      const { error } = await supabase
        .from('affiliate_offers')
        .delete()
        .eq('id', id);

      if (error) handleSupabaseError(error);
    },
  },

  // --- Configurations newsletter ---
  newsletters: {
    configs: async () => {
      const { data, error } = await supabase
        .from('newsletter_configs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) handleSupabaseError(error);
      return data!.map(dbToNewsletterConfig);
    },

    updateConfig: async (id: string, payload: Partial<NewsletterConfig>) => {
      const { data, error } = await supabase
        .from('newsletter_configs')
        .update({
          frequency: payload.frequency,
          day: payload.day,
          time: payload.time,
          timezone: payload.timezone,
          active: payload.active,
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return dbToNewsletterConfig(data!);
    },

    templates: {
      list: async () => {
        const { data, error } = await supabase
          .from('newsletter_templates')
          .select('*')
          .order('version', { ascending: false });

        if (error) handleSupabaseError(error);
        return data!.map(dbToNewsletterTemplate);
      },

      active: async () => {
        const { data, error } = await supabase
          .from('newsletter_templates')
          .select('*')
          .eq('is_active', true)
          .order('version', { ascending: false })
          .limit(1)
          .single();

        if (error || !data) return null;
        return dbToNewsletterTemplate(data);
      },

      create: async (payload: NewsletterTemplate) => {
        const { data, error } = await supabase
          .from('newsletter_templates')
          .insert({
            name: payload.name,
            slug: payload.slug,
            description: payload.description,
            html: payload.html,
            text: payload.text,
            variables: payload.variables,
            is_active: payload.isActive,
            version: payload.version || 1,
          })
          .select('*')
          .single();

        if (error) handleSupabaseError(error);
        return dbToNewsletterTemplate(data!);
      },

      update: async (id: string, payload: Partial<NewsletterTemplate>) => {
        const { data, error } = await supabase
          .from('newsletter_templates')
          .update({
            name: payload.name,
            slug: payload.slug,
            description: payload.description,
            html: payload.html,
            text: payload.text,
            variables: payload.variables,
            is_active: payload.isActive,
          })
          .eq('id', id)
          .select('*')
          .single();

        if (error) handleSupabaseError(error);
        return dbToNewsletterTemplate(data!);
      },

      activate: async (id: string) => {
        // Désactiver tous les autres templates
        await supabase
          .from('newsletter_templates')
          .update({ is_active: false })
          .neq('id', id);

        // Activer le template spécifié
        const { data, error } = await supabase
          .from('newsletter_templates')
          .update({ is_active: true })
          .eq('id', id)
          .select('*')
          .single();

        if (error) handleSupabaseError(error);
        return dbToNewsletterTemplate(data!);
      },
    },
  },

  // --- Transactions ---
  transactions: {
    list: async (userId?: string) => {
      let query = supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false });

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error } = await query;

      if (error) handleSupabaseError(error);
      return data!;
    },

    create: async (payload: {
      userId: string;
      userEmail: string;
      amount: number;
      credits: number;
      packName: string;
    }) => {
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: payload.userId,
          user_email: payload.userEmail,
          amount: payload.amount,
          credits: payload.credits,
          pack_name: payload.packName,
          status: 'COMPLETED',
        })
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return data!;
    },

    refund: async (id: string) => {
      const { data, error } = await supabase
        .from('transactions')
        .update({ status: 'REFUNDED' })
        .eq('id', id)
        .select('*')
        .single();

      if (error) handleSupabaseError(error);
      return data!;
    },
  },
};

export { SupabaseError };