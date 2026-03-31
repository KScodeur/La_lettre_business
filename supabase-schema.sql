-- Script SQL pour créer les tables Supabase
-- Exécutez ce script dans le SQL Editor de votre dashboard Supabase

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'ADVERTISER',
  credits INTEGER NOT NULL DEFAULT 0,
  avatar_initials VARCHAR(10) NOT NULL,
  company_name VARCHAR(255),
  vat_number VARCHAR(50),
  siret VARCHAR(14),
  address TEXT,
  status VARCHAR(50) DEFAULT 'ACTIVE',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des annonces
CREATE TABLE IF NOT EXISTS ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  department VARCHAR(50) NOT NULL,
  sector VARCHAR(100) NOT NULL,
  price DECIMAL(10,2),
  status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
  clicks INTEGER NOT NULL DEFAULT 0,
  ctr DECIMAL(5,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  image_url TEXT,
  cta_text VARCHAR(100),
  country VARCHAR(100),
  is_premium BOOLEAN DEFAULT FALSE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_url TEXT,
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE
);

-- Table des packs de crédits
CREATE TABLE IF NOT EXISTS packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  credits INTEGER NOT NULL,
  is_popular BOOLEAN DEFAULT FALSE,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des codes promo
CREATE TABLE IF NOT EXISTS promo_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,
  type VARCHAR(50) NOT NULL,
  value DECIMAL(10,2) NOT NULL,
  max_uses INTEGER,
  current_uses INTEGER NOT NULL DEFAULT 0,
  expiration_date TIMESTAMP WITH TIME ZONE,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des transactions
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  user_email VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  credits INTEGER NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status VARCHAR(50) NOT NULL DEFAULT 'COMPLETED',
  pack_name VARCHAR(255) NOT NULL
);

-- Table des offres affiliées
CREATE TABLE IF NOT EXISTS affiliate_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  cta_text VARCHAR(100) NOT NULL,
  target_url TEXT NOT NULL,
  image_url TEXT,
  countries JSONB NOT NULL DEFAULT '[]'::jsonb,
  departments JSONB DEFAULT '[]'::jsonb,
  active BOOLEAN DEFAULT TRUE,
  priority INTEGER NOT NULL DEFAULT 10,
  rotation_enabled BOOLEAN DEFAULT FALSE,
  served_count INTEGER DEFAULT 0,
  last_served_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des configurations newsletter
CREATE TABLE IF NOT EXISTS newsletter_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country VARCHAR(100) NOT NULL,
  frequency VARCHAR(50) NOT NULL,
  day VARCHAR(50) NOT NULL,
  time VARCHAR(10) NOT NULL,
  timezone VARCHAR(50) DEFAULT 'Europe/Paris',
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table des templates newsletter
CREATE TABLE IF NOT EXISTS newsletter_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  html TEXT NOT NULL,
  text TEXT,
  variables JSONB,
  is_active BOOLEAN DEFAULT FALSE,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour optimiser les performances
CREATE INDEX IF NOT EXISTS idx_ads_user_id ON ads(user_id);
CREATE INDEX IF NOT EXISTS idx_ads_status ON ads(status);
CREATE INDEX IF NOT EXISTS idx_ads_department ON ads(department);
CREATE INDEX IF NOT EXISTS idx_ads_country ON ads(country);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_promo_codes_code ON promo_codes(code);
CREATE INDEX IF NOT EXISTS idx_affiliate_offers_active ON affiliate_offers(active);
CREATE INDEX IF NOT EXISTS idx_affiliate_offers_priority ON affiliate_offers(priority);

-- Trigger pour mettre à jour le champ updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Appliquer le trigger sur les tables concernées
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ads_updated_at BEFORE UPDATE ON ads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_affiliate_offers_updated_at BEFORE UPDATE ON affiliate_offers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_newsletter_templates_updated_at BEFORE UPDATE ON newsletter_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) pour la sécurité
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Politiques RSL pour les utilisateurs
CREATE POLICY "Les utilisateurs peuvent voir leur propre profil" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Les utilisateurs peuvent modifier leur propre profil" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Politiques RSL pour les annonces
CREATE POLICY "Les utilisateurs peuvent voir leurs annonces" ON ads
  FOR SELECT USING (auth.uid() = user_id OR (SELECT role FROM users WHERE id = auth.uid()) = 'ADMIN');

CREATE POLICY "Les utilisateurs peuvent créer leurs annonces" ON ads
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent modifier leurs annonces" ON ads
  FOR UPDATE USING (auth.uid() = user_id OR (SELECT role FROM users WHERE id = auth.uid()) = 'ADMIN');

CREATE POLICY "Les utilisateurs peuvent supprimer leurs annonces" ON ads
  FOR DELETE USING (auth.uid() = user_id);

-- Politiques RSL pour les transactions
CREATE POLICY "Les utilisateurs peuvent voir leurs transactions" ON transactions
  FOR SELECT USING (auth.uid() = user_id OR (SELECT role FROM users WHERE id = auth.uid()) = 'ADMIN');

-- Tables publiques (sans RSL pour simplifier)
ALTER TABLE packs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tout le monde peut voir les packs" ON packs FOR SELECT USING (true);

ALTER TABLE promo_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tout le monde peut voir les codes promo actifs" ON promo_codes FOR SELECT USING (active = true);

ALTER TABLE affiliate_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tout le monde peut voir les offres affiliées actives" ON affiliate_offers FOR SELECT USING (active = true);

ALTER TABLE newsletter_configs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tout le monde peut voir les configs newsletter" ON newsletter_configs FOR SELECT USING (true);

ALTER TABLE newsletter_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tout le monde peut voir les templates newsletter" ON newsletter_templates FOR SELECT USING (true);

-- Données initiales pour les packs
INSERT INTO packs (name, description, price, credits, is_popular, features) VALUES
  ('Starter', 'Pack de démarrage parfait pour tester notre service', 29.00, 5, false, ARRAY['5 annonces', 'Support email', 'Statistiques basiques']::jsonb),
  ('Business', 'Pack idéal pour les petites entreprises', 79.00, 15, true, ARRAY['15 annonces', 'Support prioritaire', 'Statistiques détaillées', 'Export Excel']::jsonb),
  ('Enterprise', 'Pack complet pour les grandes entreprises', 199.00, 40, false, ARRAY['40 annonces', 'Account manager dédié', 'Analytics avancés', 'API accès', 'Personnalisation']::jsonb)
ON CONFLICT DO NOTHING;

-- Créer une fonction pour les admins (si nécessaire)
-- Note: Vous pouvez créer des admins manuellement via le dashboard Supabase ou SQL

COMMIT;