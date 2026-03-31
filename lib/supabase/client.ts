import { createClient } from '@supabase/supabase-js';

// Variables d'environnement Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Validation des variables d'environnement
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Variables Supabase manquantes. Veuillez configurer VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans votre fichier .env');
}

// Création du client Supabase
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storage: localStorage,
  },
  db: {
    schema: 'public',
  },
});

// Types pour les tables Supabase
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string;
          role: string;
          credits: number;
          avatar_initials: string;
          company_name?: string;
          vat_number?: string;
          siret?: string;
          address?: string;
          status?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      ads: {
        Row: {
          id: string;
          title: string;
          body: string;
          department: string;
          sector: string;
          price?: number;
          status: string;
          clicks: number;
          ctr: number;
          created_at: string;
          updated_at: string;
          image_url?: string;
          cta_text?: string;
          country?: string;
          is_premium?: boolean;
          user_id: string;
          target_url?: string;
          start_date?: string;
          end_date?: string;
        };
        Insert: Omit<Database['public']['Tables']['ads']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['ads']['Insert']>;
      };
      packs: {
        Row: {
          id: string;
          name: string;
          description: string;
          price: number;
          credits: number;
          is_popular?: boolean;
          features: string[];
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['packs']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['packs']['Insert']>;
      };
      promo_codes: {
        Row: {
          id: string;
          code: string;
          type: string;
          value: number;
          max_uses?: number;
          current_uses: number;
          expiration_date?: string;
          active: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['promo_codes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['promo_codes']['Insert']>;
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          user_email: string;
          amount: number;
          credits: number;
          date: string;
          status: string;
          pack_name: string;
        };
        Insert: Omit<Database['public']['Tables']['transactions']['Row'], 'id' | 'date'>;
        Update: Partial<Database['public']['Tables']['transactions']['Insert']>;
      };
      affiliate_offers: {
        Row: {
          id: string;
          title: string;
          body: string;
          cta_text: string;
          target_url: string;
          image_url?: string;
          countries: string[];
          departments?: string[];
          active: boolean;
          priority: number;
          rotation_enabled?: boolean;
          served_count?: number;
          last_served_at?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['affiliate_offers']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['affiliate_offers']['Insert']>;
      };
      newsletter_configs: {
        Row: {
          id: string;
          country: string;
          frequency: string;
          day: string;
          time: string;
          timezone: string;
          active: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['newsletter_configs']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['newsletter_configs']['Insert']>;
      };
      newsletter_templates: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description?: string;
          html: string;
          text?: string;
          variables?: Record<string, unknown>;
          is_active: boolean;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['newsletter_templates']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['newsletter_templates']['Insert']>;
      };
    };
  };
}

// Helper pour les types
export type Tables = Database['public']['Tables'];
export type Row<T extends keyof Tables> = Tables[T]['Row'];
export type Insert<T extends keyof Tables> = Tables[T]['Insert'];
export type Update<T extends keyof Tables> = Tables[T]['Update'];