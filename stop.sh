#!/bin/bash

# Script d'arrêt pour LLB-v2
# Utilisation: ./stop.sh

echo "🛑 Arrêt de LLB-v2..."

pm2 stop ecosystem.config.cjs
pm2 delete ecosystem.config.cjs

echo "✅ Services arrêtés"
