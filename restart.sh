#!/bin/bash

# Script de redémarrage pour LLB-v2
# Utilisation: ./restart.sh

echo "🔄 Redémarrage de LLB-v2..."

pm2 restart ecosystem.config.cjs

echo "✅ Services redémarrés"
echo ""
echo "📊 Statut:"
pm2 status
