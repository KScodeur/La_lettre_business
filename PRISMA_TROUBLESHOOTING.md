# 🔧 Guide de Dépannage Prisma - Problèmes de Cache et Migration

**Date :** 26 janvier 2026
**Projet :** LLB-v2

---

## 📋 Sommaire

1. [Symptômes des problèmes de cache Prisma](#symptômes-des-problèmes-de-cache-prisma)
2. [Commandes de diagnostic](#commandes-de-diagnostic)
3. [Commandes de résolution](#commandes-de-résolution)
4. [Bonnes pratiques](#bonnes-pratiques)
5. [Workflow de développement recommandé](#workflow-de-développement-recommandé)
6. [Script de nettoyage automatique](#script-de-nettoyage-automatique)

---

## 🔍 Symptômes des Problèmes de Cache Prisma

### Problèmes fréquents rencontrés

- ❌ `TypeError: Prisma cannot find the field...` (champ qui existe pourtant)
- ❌ `TypeError: Cannot read property 'findUnique' of undefined`
- ❌ `Unknown arg` error (argument qui existe dans le schema)
- ❌ Les champs ajoutés au schema ne sont pas reconnus
- ❌ `error: Error: @default can't use CUID()` sur un champ qui existe déjà
- ❌ Erreur de validation sur un champ qui vient d'être ajouté

### Causes probables

1. **Client Prisma non régénéré** après modification du schema
2. **Cache Node.js** avec des anciennes versions
3. **Migration non appliquée** dans la base de données
4. **Build Next.js** avec ancien client Prisma
4. **Contenu de migration incorrect** (copier-coller mal fait)

---

## 🩺 Commandes de Diagnostic

### 1. Vérifier l'état de Prisma

```bash
# Vérifier la connexion à la base de données
npx prisma db push --accept-data-loss
```

### 2. Vérifier le schéma actuel de la base

```bash
# Voir le schéma actuel de la base de données
npx prisma db execute --stdin
# Puis entrer : SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = 'public';
```

### 3. Diagnostiquer le problème

```bash
# Créer un script de diagnostic
cat > check_loaded_prisma.cjs << 'EOF'
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkSchema() {
  console.log('\n=== CHECKING PRISMA CLIENT ===\n')

  // Check if model exists
  try {
    const models = Object.keys(prisma._engine.dsl.datamodel.models)
    console.log('✅ Available models:', models)

    // Check specific model fields
    if (prisma.ad) {
      const fields = Object.keys(prisma._engine.dsl.datamodel.models.Ad.fields)
      console.log('\n✅ Ad model fields:', fields)

      // Check for specific field
      if (fields.includes('adPrice')) {
        console.log('\n✅ adPrice field EXISTS in Prisma Client')
      } else {
        console.log('\n❌ adPrice field MISSING in Prisma Client')
      }
    }
  } catch (error) {
    console.error('❌ Error:', error.message)
  }

  await prisma.$disconnect()
}

checkSchema()
EOF

node check_loaded_prisma.cjs
```

### 4. Comparer schema vs base de données

```bash
# Créer un script de comparaison
cat > check_schema.cjs << 'EOF'
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkSchemaVsDatabase() {
  console.log('\n=== CHECKING SCHEMA VS DATABASE ===\n')

  try {
    // Try to query a table
    const result = await prisma.$queryRaw`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'Ad'
    `
    console.log('✅ Database Ad table columns:', result)

    // Check if adPrice column exists
    const hasAdPrice = result.some(col => col.column_name === 'adPrice')
    if (hasAdPrice) {
      console.log('\n✅ adPrice column EXISTS in database')
    } else {
      console.log('\n❌ adPrice column MISSING in database')
    }
  } catch (error) {
    console.error('❌ Error:', error.message)
  }

  await prisma.$disconnect()
}

checkSchemaVsDatabase()
EOF

node check_schema.cjs
```

---

## 🛠️ Commandes de Résolution

### 🔥 SOLUTION COMPLÈTE (à utiliser en premier)

```bash
# 1. Arrêter tous les processus Node.js
pkill -f "node"
pkill -f "next"

# 2. Nettoyer TOUT (cache, build, migrations)
rm -rf .next
rm -rf node_modules/.prisma
rm -rf prisma/migrations/*_migration_lock
rm -rf prisma/migrations/migration_lock.toml

# 3. Régénérer le client Prisma
npx prisma generate

# 4. Vérifier/générer la migration manquante
npx prisma migrate dev --create-only --name fix_ad_price

# 5. Vérifier le contenu de la migration
cat prisma/migrations/*_fix_ad_price/migration.sql

# 6. Appliquer la migration
npx prisma migrate dev

# 7. Vérifier que le schema est synchronisé
npx prisma db push

# 8. Relancer le serveur
npm run dev
```

### 📝 SOLUTION PAS À PAS (si la solution complète échoue)

#### Étape 1: Identifier le problème exact

```bash
# Vérifier si le champ existe dans schema.prisma
grep -n "adPrice" prisma/schema.prisma

# Vérifier si le champ existe dans la base de données
psql $DATABASE_URL -c "\d Ad" | grep adPrice
```

#### Étape 2: Corriger le schema si nécessaire

```bash
# Éditer le fichier schema.prisma
nano prisma/schema.prisma
# Ajouter/modifier le champ adPrice si nécessaire
```

#### Étape 3: Créer une nouvelle migration

```bash
# Option A: Créer une migration sans l'appliquer
npx prisma migrate dev --create-only --name fix_ad_price_field

# Option B: Créer et appliquer la migration
npx prisma migrate dev --name fix_ad_price_field
```

#### Étape 4: Vérifier et corriger le SQL de la migration

```bash
# Voir la migration créée
cat prisma/migrations/*_fix_ad_price_field/migration.sql

# Si le SQL est vide ou incorrect, le modifier manuellement
nano prisma/migrations/*_fix_ad_price_field/migration.sql
```

**Exemple de SQL correct pour ajouter un champ :**

```sql
-- Si le champ n'existe pas
ALTER TABLE "Ad" ADD COLUMN "adPrice" DECIMAL(10,2);

-- Si le champ existe mais avec un mauvais type
ALTER TABLE "Ad" ALTER COLUMN "adPrice" TYPE DECIMAL(10,2);
```

#### Étape 5: Appliquer la migration

```bash
# Appliquer toutes les migrations en attente
npx prisma migrate dev

# OU forcer la synchronisation (DANGER: perte de données potentielle)
npx prisma db push --accept-data-loss
```

#### Étape 6: Régénérer le client Prisma

```bash
# Régénérer le client avec le nouveau schéma
npx prisma generate

# OU pour faire un nettoyage complet
rm -rf node_modules/.prisma
npx prisma generate
```

#### Étape 7: Nettoyer et rebuild Next.js

```bash
# Nettoyer le build Next.js
rm -rf .next

# Rebuild (si en production)
npm run build
```

#### Étape 8: Redémarrer le serveur

```bash
# Arrêter tous les processus
pkill -f "node"
pkill -f "next"

# Relancer
npm run dev
```

---

## 🔄 Solutions Spécifiques par Problème

### Problème: "Cannot find field adPrice"

```bash
# Le champ existe dans schema.prisma mais pas dans le client généré

# Solution rapide
npx prisma generate && rm -rf .next && npm run dev

# Solution complète
rm -rf node_modules/.prisma
rm -rf .next
npx prisma generate
npx prisma migrate dev
npm run dev
```

### Problème: "Unknown arg" dans une opération Prisma

```bash
# L'argument existe dans schema.prisma mais pas reconnu

# Diagnostic
cat > check_unknown_arg.cjs << 'EOF'
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkArg() {
  // Vérifier les arguments disponibles
  console.log('Ad model:', Object.keys(prisma._engine.dsl.datamodel.models.Ad))
  console.log('Ad fields:', Object.keys(prisma._engine.dsl.datamodel.models.Ad.fields))

  await prisma.$disconnect()
}
checkArg()
EOF

node check_unknown_arg.cjs

# Solution
npx prisma generate
rm -rf .next
npm run dev
```

### Problème: Migration avec SQL vide

```bash
# La migration a été créée mais le SQL est vide

# 1. Supprimer la migration vide
rm -rf prisma/migrations/*_nom_migration

# 2. Vérifier le schema
cat prisma/schema.prisma

# 3. Recréer la migration
npx prisma migrate dev --create-only --name nom_migration

# 4. Vérifier et corriger le SQL
cat prisma/migrations/*_nom_migration/migration.sql

# Si le SQL est toujours vide, le modifier manuellement
nano prisma/migrations/*_nom_migration/migration.sql

# 5. Appliquer
npx prisma migrate dev
```

### Problème: Conflit de migrations

```bash
# Plusieurs développeurs ont créé des migrations en conflit

# Solution: fusionner les migrations
npx prisma migrate resolve --rolled-back "[nom_de_la_migration]"

# OU: reset et reprendre depuis le début (DANGER: perte de données en dev)
npx prisma migrate reset --force

# OU: créer une nouvelle migration qui résout le conflit
npx prisma migrate dev --name resolve_conflict
```

### Problème: Base de données out of sync

```bash
# Le schema.prisma et la base de données ne sont pas synchronisés

# Voir les différences
npx prisma migrate dev --create-only

# Forcer la synchronisation (DANGER en production!)
npx prisma db push --accept-data-loss

# OU créer une migration propre
npx prisma migrate dev --name sync_database
```

---

## ✅ Bonnes Pratiques

### 🎯 Règle d'or: TOUJOURS régénérer après modification du schema

```bash
# À CHAQUE fois que vous modifiez schema.prisma :
npx prisma generate
```

### 📦 Workflow de modification du schema

#### 1. Modifier le schema

```bash
nano prisma/schema.prisma
```

#### 2. Vérifier la syntaxe

```bash
npx prisma validate
```

#### 3. Créer une migration

```bash
npx prisma migrate dev --create-only --name description_de_la_modification
```

#### 4. Vérifier le SQL généré

```bash
cat prisma/migrations/*_description_de_la_modification/migration.sql
```

#### 5. Corriger si nécessaire

```bash
nano prisma/migrations/*_description_de_la_modification/migration.sql
```

#### 6. Appliquer la migration

```bash
npx prisma migrate dev
```

#### 7. Régénérer le client

```bash
npx prisma generate
```

#### 8. Nettoyer Next.js

```bash
rm -rf .next
```

#### 9. Redémarrer le serveur

```bash
npm run dev
```

### 🚀 Commandes alias (facultatif)

Ajouter à votre `~/.bashrc` ou `~/.zshrc` :

```bash
# Alias Prisma
alias prisma-reset='pkill -f "node" && rm -rf .next node_modules/.prisma && npx prisma generate && npx prisma migrate dev'
alias prisma-clean='rm -rf .next node_modules/.prisma'
alias prisma-regen='npx prisma generate'
alias prisma-migrate='npx prisma migrate dev'
alias prisma-push='npx prisma db push'
alias prisma-validate='npx prisma validate && npx prisma generate'
```

### 📝 Checklist avant de commit

```bash
# 1. Valider le schema
npx prisma validate

# 2. Vérifier que toutes les migrations sont appliquées
npx prisma migrate status

# 3. Régénérer le client
npx prisma generate

# 4. Tester que l'application démarre
npm run dev

# 5. Vérifier que les nouveaux champs sont accessibles
node -e "const {PrismaClient} = require('@prisma/client'); const p = new PrismaClient(); console.log(Object.keys(p.ad))"
```

### 🛡️ Précautions en production

```bash
# JAMAIS de push en production
npx prisma db push --accept-data-loss  # ❌ NE PAS FAIRE

# TOUJOURS utiliser migrate en production
npx prisma migrate deploy  # ✅ CORRECT

# Vérifier d'abord en staging
npx prisma migrate dev --name test_migration  # En dev
npx prisma migrate status  # Vérifier
npx prisma migrate deploy  # En prod
```

---

## 📋 Workflow de Développement Recommandé

### Scénario 1: Ajouter un champ à un modèle existant

```bash
# 1. Modifier schema.prisma
nano prisma/schema.prisma
# Ajouter: adPrice Decimal @db.Decimal(10,2)

# 2. Valider
npx prisma validate

# 3. Créer migration
npx prisma migrate dev --name add_ad_price

# 4. Vérifier le SQL généré
cat prisma/migrations/*_add_ad_price/migration.sql
# Doit contenir: ALTER TABLE "Ad" ADD COLUMN "adPrice" DECIMAL(10,2);

# 5. Si SQL vide, le corriger
nano prisma/migrations/*_add_ad_price/migration.sql

# 6. Régénérer
npx prisma generate

# 7. Nettoyer Next.js
rm -rf .next

# 8. Redémarrer
npm run dev
```

### Scénario 2: Créer un nouveau modèle

```bash
# 1. Ajouter le modèle dans schema.prisma
nano prisma/schema.prisma
# Ajouter le nouveau modèle complet

# 2. Valider
npx prisma validate

# 3. Créer migration
npx prisma migrate dev --name add_new_model

# 4. Vérifier le SQL
cat prisma/migrations/*_add_new_model/migration.sql
# Doit contenir: CREATE TABLE "NewModel"...

# 5. Régénérer
npx prisma generate

# 6. Nettoyer
rm -rf .next

# 7. Redémarrer
npm run dev
```

### Scénario 3: Modifier un champ existant

```bash
# 1. Modifier le champ dans schema.prisma
nano prisma/schema.prisma
# Modifier le type ou les attributs

# 2. Valider
npx prisma validate

# 3. Créer migration
npx prisma migrate dev --name modify_field_type

# 4. Vérifier le SQL (CRITIQUE!)
cat prisma/migrations/*_modify_field_type/migration.sql
# Doit contenir: ALTER TABLE "Table" ALTER COLUMN "field" TYPE...

# 5. Si SQL vide, LE MODIFIER MANUELLEMENT
nano prisma/migrations/*_modify_field_type/migration.sql
# Ajouter le bon SQL ALTER COLUMN

# 6. Régénérer
npx prisma generate

# 7. Nettoyer
rm -rf .next

# 8. Redémarrer
npm run dev
```

### Scénario 4: Travailler en équipe

```bash
# Quand vous pull des changements avec de nouvelles migrations

# 1. Pull les changements
git pull origin main

# 2. Appliquer les nouvelles migrations
npx prisma migrate dev

# 3. Régénérer le client
npx prisma generate

# 4. Nettoyer Next.js
rm -rf .next

# 5. Redémarrer
npm run dev
```

### Scénario 5: Conflit de migrations

```bash
# Quand deux devs ont créé des migrations en parallèle

# 1. Résoudre le conflit git normalement
git merge feature-branch

# 2. Vérifier l'état des migrations
npx prisma migrate status

# 3. Si conflit, marquer la migration comme résolue
npx prisma migrate resolve --applied "[nom_de_la_migration]"

# 4. OU rollback et rejouer
npx prisma migrate resolve --rolled-back "[nom_de_la_migration]"
npx prisma migrate dev

# 5. Régénérer
npx prisma generate

# 6. Nettoyer
rm -rf .next

# 7. Redémarrer
npm run dev
```

---

## 🤖 Script de Nettoyage Automatique

Créer un script `scripts/prisma-fix.sh` :

```bash
#!/bin/bash

echo "🔧 Prisma Troubleshooting Script"
echo "================================"
echo ""

# Fonction pour afficher les options
show_options() {
  echo "Options :"
  echo "1) Nettoyage complet (recommandé)"
  echo "2) Régénérer le client seulement"
  echo "3) Recréer la dernière migration"
  echo "4) Vérifier l'état des migrations"
  echo "5) Diagnostic du schema"
  echo "6) Quitter"
  echo ""
}

# Fonction de nettoyage complet
clean_all() {
  echo "🧹 Nettoyage complet..."

  echo "  → Arrêt des processus Node.js"
  pkill -f "node" 2>/dev/null
  pkill -f "next" 2>/dev/null

  echo "  → Suppression du cache Next.js"
  rm -rf .next

  echo "  → Suppression du cache Prisma"
  rm -rf node_modules/.prisma

  echo "  → Suppression des locks de migration"
  rm -rf prisma/migrations/*_migration_lock 2>/dev/null
  rm -rf prisma/migrations/migration_lock.toml 2>/dev/null

  echo "  → Régénération du client Prisma"
  npx prisma generate

  echo "  → Application des migrations"
  npx prisma migrate dev

  echo ""
  echo "✅ Nettoyage terminé !"
  echo "🚀 Relancez avec: npm run dev"
}

# Fonction régénération simple
regenerate_only() {
  echo "🔄 Régénération du client Prisma..."
  npx prisma generate
  rm -rf .next
  echo "✅ Fait ! Relancez avec: npm run dev"
}

# Fonction recréer migration
recreate_migration() {
  echo "📝 Recréation de la dernière migration..."

  # Trouver la dernière migration
  LAST_MIGRATION=$(ls -t prisma/migrations | head -1)

  if [ -n "$LAST_MIGRATION" ]; then
    echo "  → Dernière migration: $LAST_MIGRATION"
    read -p "  → Supprimer et recréer ? (y/n) " -n 1 -r
    echo

    if [[ $REPLY =~ ^[Yy]$ ]]; then
      rm -rf "prisma/migrations/$LAST_MIGRATION"
      echo "  → Migration supprimée"
      echo "  → Création nouvelle migration..."
      npx prisma migrate dev
      npx prisma generate
      rm -rf .next
      echo "✅ Fait ! Relancez avec: npm run dev"
    fi
  else
    echo "❌ Aucune migration trouvée"
  fi
}

# Fonction vérifier migrations
check_migrations() {
  echo "📊 État des migrations:"
  npx prisma migrate status
  echo ""
  echo "📝 Migrations appliquées:"
  ls -1 prisma/migrations
}

# Fonction diagnostic
diagnose() {
  echo "🔍 Diagnostic du schema..."

  # Vérifier la syntaxe
  echo "  → Validation du schema..."
  npx prisma validate

  # Créer et exécuter le script de diagnostic
  cat > /tmp/prisma_diagnostic.cjs << 'EOF'
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function diagnose() {
  console.log('\n  → Models disponibles:')
  try {
    const models = Object.keys(prisma._engine.dsl.datamodel.models)
    models.forEach(m => console.log(`     - ${m}`))

    console.log('\n  → Test de connexion:')
    await prisma.$connect()
    console.log('     ✅ Connexion OK')

    await prisma.$disconnect()
  } catch (error) {
    console.error(`     ❌ Erreur: ${error.message}`)
  }
}

diagnose()
EOF

  node /tmp/prisma_diagnostic.cjs
  rm /tmp/prisma_diagnostic.cjs
}

# Boucle principale
while true; do
  show_options
  read -p "Choisissez une option (1-6): " choice

  case $choice in
    1) clean_all; break ;;
    2) regenerate_only; break ;;
    3) recreate_migration; break ;;
    4) check_migrations ;;
    5) diagnose ;;
    6) echo "👋 Au revoir !"; exit 0 ;;
    *) echo "❌ Option invalide" ;;
  esac

  echo ""
  read -p "Appuyez sur Enter pour continuer..."
  clear
done
```

Rendre le script exécutable :

```bash
chmod +x scripts/prisma-fix.sh

# Utilisation
./scripts/prisma-fix.sh
```

### Version package.json

Ajouter dans `package.json` :

```json
{
  "scripts": {
    "prisma:fix": "bash scripts/prisma-fix.sh",
    "prisma:clean": "rm -rf .next node_modules/.prisma && npx prisma generate",
    "prisma:reset": "npx prisma migrate reset --force",
    "prisma:regen": "npx prisma generate",
    "prisma:push": "npx prisma db push",
    "prisma:studio": "npx prisma studio"
  }
}
```

Utilisation :

```bash
npm run prisma:fix      # Script interactif complet
npm run prisma:clean    # Nettoyage rapide
npm run prisma:regen    # Régénérer seulement
npm run prisma:push     # Push le schema (attention)
npm run prisma:studio   # Ouvrir Prisma Studio
```

---

## 📚 Références Rapides

### Commandes essentielles

```bash
# Validation
npx prisma validate

# Migration
npx prisma migrate dev              # Créer et appliquer migration
npx prisma migrate dev --create-only # Créer sans appliquer
npx prisma migrate deploy           # Déployer en prod
npx prisma migrate reset            # Reset la BD (dev only)
npx prisma migrate status           # Voir l'état

# Génération
npx prisma generate                 # Régénérer le client

# Push (attention en prod!)
npx prisma db push                  # Synchroniser sans migration
npx prisma db push --accept-data-loss

# Studio
npx prisma studio                   # UI pour voir la BD

# Format
npx prisma format                   # Formatter le schema
```

### Fichiers importants

```
prisma/
├── schema.prisma              # Schema principal
├── migrations/                # Dossier des migrations
│   ├── 20230101_init/
│   │   └── migration.sql      # SQL de la migration
│   └── migration_lock.toml    # Lock de migration
└── seed.ts                    # Seed script (optionnel)

node_modules/
└── .prisma/
    └── client/                # Client généré
        └── index.js           # Fichier principal

.next/                         # Cache Next.js (à nettoyer)
```

### Variables d'environnement

```bash
# .env
DATABASE_URL="postgresql://user:password@localhost:5432/dbname"
```

---

## 🚨 Erreurs Courantes et Solutions

### Erreur: "P3006"

```
Migration ... failed to apply cleanly to the shadow database.
```

**Solution:**
```bash
npx prisma migrate resolve --rolled-back "[nom_de_la_migration]"
npx prisma migrate dev
```

### Erreur: "P3005"

```
The database schema is not empty.
```

**Solution:**
```bash
npx prisma migrate reset --force  # En dev seulement!
```

### Erreur: "P1001"

```
Can't reach database server at ...
```

**Solution:**
```bash
# Vérifier la connexion
psql $DATABASE_URL

# Vérifier DATABASE_URL dans .env
cat .env | grep DATABASE_URL
```

### Erreur: "P1009"

```
Failed to migrate database.
```

**Solution:**
```bash
# Vérifier le SQL de la migration
cat prisma/migrations/*_nom/migration.sql

# Corriger manuellement si nécessaire
nano prisma/migrations/*_nom/migration.sql

# Appliquer à nouveau
npx prisma migrate dev
```

### Erreur: "P1010"

```
Migration ... contains a failed migration.
```

**Solution:**
```bash
npx prisma migrate resolve --rolled-back "[nom_de_la_migration]"
npx prisma migrate dev
```

---

## 🎯 Checklist de Dépannage Rapide

Quand vous avez un problème Prisma :

1. ✅ **Valider le schema**
   ```bash
   npx prisma validate
   ```

2. ✅ **Vérifier les migrations**
   ```bash
   npx prisma migrate status
   ```

3. ✅ **Régénérer le client**
   ```bash
   npx prisma generate
   ```

4. ✅ **Nettoyer Next.js**
   ```bash
   rm -rf .next
   ```

5. ✅ **Redémarrer le serveur**
   ```bash
   pkill -f "node" && npm run dev
   ```

6. ✅ **Si toujours pas résolu, faire un nettoyage complet**
   ```bash
   npm run prisma:fix
   ```

---

## 📞 Besoin d'aide ?

- Documentation Prisma: https://www.prisma.io/docs
- Prisma Migrations: https://www.prisma.io/docs/concepts/components/prisma-migrate
- Erreurs Prisma: https://www.prisma.io/docs/reference/api-reference/error-reference

---

**Document créé pour LLB-v2**
**Dernière mise à jour : 26 janvier 2026**
