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
  find prisma/migrations -name "*_migration_lock" -type d -exec rm -rf {} + 2>/dev/null
  rm -f prisma/migrations/migration_lock.toml 2>/dev/null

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
  LAST_MIGRATION=$(ls -t prisma/migrations 2>/dev/null | head -1)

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
  ls -1 prisma/migrations 2>/dev/null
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
    if (prisma._engine && prisma._engine.dsl && prisma._engine.dsl.datamodel) {
      const models = Object.keys(prisma._engine.dsl.datamodel.models)
      models.forEach(m => console.log(`     - ${m}`))
    }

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
