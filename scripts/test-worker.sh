#!/bin/bash

# ===========================================
# SCRIPT DE TEST - WORKER NEWSLETTER
# ===========================================

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

success() {
  echo -e "${GREEN}✅${NC} $1"
}

error() {
  echo -e "${RED}❌${NC} $1"
}

warning() {
  echo -e "${YELLOW}⚠️${NC} $1"
}

info() {
  echo -e "${BLUE}ℹ️${NC} $1"
}

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}  TEST WORKER - NEWSLETTER               ${NC}"
echo -e "${YELLOW}========================================${NC}"
echo ""

# ===========================================
# TEST 1 : Vérifier Redis
# ===========================================
echo -e "${YELLOW}[1/6]${NC} Vérification Redis..."

if command -v redis-cli &> /dev/null; then
  if redis-cli ping > /dev/null 2>&1; then
    success "Redis est actif"
    REDIS_VERSION=$(redis-cli INFO server | grep redis_version | cut -d: -f2 | tr -d '\r')
    info "Version: $REDIS_VERSION"
  else
    error "Redis n'est pas démarré"
    info "Commande: redis-server"
    exit 1
  fi
else
  error "redis-cli non installé"
  exit 1
fi

echo ""

# ===========================================
# TEST 2 : Clés BullMQ dans Redis
# ===========================================
echo -e "${YELLOW}[2/6]${NC} Clés BullMQ dans Redis..."

QUEUE_NAME="newsletter-dispatch"
BULL_KEYS=$(redis-cli KEYS "bull:*" 2>/dev/null)

if [ -z "$BULL_KEYS" ]; then
  warning "Aucune clé BullMQ trouvée"
  info "C'est normal si aucun job n'a encore été créé"
else
  BULL_COUNT=$(echo "$BULL_KEYS" | wc -l)
  success "$BULL_COUNT clé(s) BullMQ trouvée(s)"

  echo ""
  info "Clés trouvées :"
  echo "$BULL_KEYS" | while read key; do
    echo "  - $key"
  done
fi

echo ""

# ===========================================
# TEST 3 : Jobs en attente
# ===========================================
echo -e "${YELLOW}[3/6]${NC} Jobs en attente..."

WAITING_KEY="bull:$QUEUE_NAME:waiting"
WAITING_COUNT=$(redis-cli LLEN "$WAITING_KEY" 2>/dev/null || echo "0")

if [ "$WAITING_COUNT" -gt 0 ]; then
  success "$WAITING_COUNT job(s) en attente"

  echo ""
  info "Détail des jobs en attente :"
  redis-cli LRANGE "$WAITING_KEY" 0 -1 2>/dev/null | while read job; do
    if [ -n "$job" ]; then
      echo "  - Job: $job"
    fi
  done
else
  info "Aucun job en attente"
fi

echo ""

# ===========================================
# TEST 4 : Jobs actifs
# ===========================================
echo -e "${YELLOW}[4/6]${NC} Jobs actifs..."

ACTIVE_KEY="bull:$QUEUE_NAME:active"
ACTIVE_COUNT=$(redis-cli LLEN "$ACTIVE_KEY" 2>/dev/null || echo "0")

if [ "$ACTIVE_COUNT" -gt 0 ]; then
  success "$ACTIVE_COUNT job(s) en cours de traitement"

  echo ""
  info "Détail des jobs actifs :"
  redis-cli LRANGE "$ACTIVE_KEY" 0 -1 2>/dev/null | while read job; do
    if [ -n "$job" ]; then
      echo "  - Job: $job"
    fi
  done
else
  info "Aucun job en cours de traitement"
fi

echo ""

# ===========================================
# TEST 5 : Jobs terminés
# ===========================================
echo -e "${YELLOW}[5/6]${NC} Jobs terminés..."

COMPLETED_KEY="bull:$QUEUE_NAME:completed"
COMPLETED_COUNT=$(redis-cli SCARD "$COMPLETED_KEY" 2>/dev/null || echo "0")

if [ "$COMPLETED_COUNT" -gt 0 ]; then
  success "$COMPLETED_COUNT job(s) terminé(s)"

  # Récupérer quelques jobs terminés
  echo ""
  info "Exemples de jobs terminés :"
  redis-cli SRANDMEMBER "$COMPLETED_KEY" 3 2>/dev/null | while read job; do
    if [ -n "$job" ]; then
      echo "  - Job: $job"
    fi
  done
else
  info "Aucun job terminé (ou clean activé)"
fi

echo ""

# ===========================================
# TEST 6 : Jobs échoués
# ===========================================
echo -e "${YELLOW}[6/6]${NC} Jobs échoués..."

FAILED_KEY="bull:$QUEUE_NAME:failed"
FAILED_COUNT=$(redis-cli SCARD "$FAILED_KEY" 2>/dev/null || echo "0")

if [ "$FAILED_COUNT" -gt 0 ]; then
  warning "$FAILED_COUNT job(s) échoué(s)"

  echo ""
  info "Jobs échoués :"
  redis-cli SMEMBERS "$FAILED_KEY" 2>/dev/null | while read job; do
    if [ -n "$job" ]; then
      echo "  - Job: $job"
    fi
  done

  echo ""
  warning "Vérifiez les logs du worker pour plus de détails"
else
  success "Aucun job échoué"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  RÉSUMÉ                                 ${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

echo "┌─────────────────────────────────────┐"
echo "│ Statut de la queue BullMQ            │"
echo "├─────────────────────────────────────┤"
echo "│ En attente : $WAITING_COUNT                              │"
echo "│ Actifs    : $ACTIVE_COUNT                              │"
echo "│ Terminés  : $COMPLETED_COUNT                              │"
echo "│ Échoués   : $FAILED_COUNT                              │"
echo "└─────────────────────────────────────┘"
echo ""

if [ "$FAILED_COUNT" -gt 0 ]; then
  warning "Il y a des jobs échoués - Vérifiez les logs"
  echo "  Logs: tail -f server/logs/worker.log"
fi

if [ "$ACTIVE_COUNT" -gt 0 ]; then
  success "Le worker est actif et traite des jobs"
else
  info "Aucun job en cours - Le worker est en attente"
fi

echo ""
info "Commandes utiles :"
echo "  Voir tous les jobs Redis: redis-cli KEYS 'bull:*'"
echo "  Vider la queue: redis-cli DEL bull:$QUEUE_NAME:waiting"
echo "  Logs worker: tail -f server/logs/worker.log"
echo "  Démarrer worker: cd server && npm run worker:newsletter"

echo ""
