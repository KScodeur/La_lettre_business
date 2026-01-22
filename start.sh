#!/bin/bash

# Script de démarrage pour LLB-v2 en mode développement
# Utilisation: ./start.sh

set -e

echo "🚀 Démarrage de LLB-v2 en mode développement..."

# Vérifier que PM2 est installé
if ! command -v pm2 &> /dev/null; then
    echo "❌ PM2 n'est pas installé. Installation en cours..."
    npm install -g pm2
fi

# Créer les dossiers de logs si nécessaires
sudo mkdir -p /var/log/pm2
sudo chown $USER:$USER /var/log/pm2

# Installer les dépendances si nécessaire
if [ ! -d "node_modules" ]; then
    echo "📦 Installation des dépendances frontend..."
    npm install
fi

if [ ! -d "server/node_modules" ]; then
    echo "📦 Installation des dépendances backend..."
    cd server && npm install && cd ..
fi

# Lancer les applications avec PM2
echo "🔄 Démarrage des services avec PM2..."
pm2 start ecosystem.config.cjs

# Sauvegarder la configuration PM2
pm2 save

# Afficher le statut
echo ""
echo "✅ LLB-v2 est démarré !"
echo ""
echo "📊 Statut des services:"
pm2 status
echo ""
echo "📝 Logs en temps réel (Ctrl+C pour quitter):"
echo "   pm2 logs"
echo ""
echo "🔧 Commandes utiles:"
echo "   pm2 restart llb2-frontend  - Redémarrer le frontend"
echo "   pm2 restart llb2-backend   - Redémarrer le backend"
echo "   pm2 stop all              - Arrêter tous les services"
echo "   pm2 monit                 - Moniteur en temps réel"
