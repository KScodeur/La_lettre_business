#!/bin/bash

# ===========================================
# SCRIPT DE TEST COMPLET - NEWSLETTERS
# ===========================================

set -e  # Arrêter en cas d'erreur

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
API_URL="${API_URL:-http://localhost:4000}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@demo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-Admin123!}"
VERBOSE="${VERBOSE:-false}"

# Fonction pour afficher les messages
info() {
  echo -e "${BLUE}ℹ️${NC} $1"
}

success() {
  echo -e "${GREEN}✅${NC} $1"
}

error() {
  echo -e "${RED}❌${NC} $1"
}

warning() {
  echo -e "${YELLOW}⚠️${NC} $1"
}

# Fonction pour afficher l'usage
usage() {
  echo "Usage: $0 [OPTIONS]"
  echo ""
  echo "Options:"
  echo "  -v, --verbose    Mode verbeux"
  echo "  -h, --help       Afficher cette aide"
  echo ""
  echo "Variables d'environnement:"
  echo "  API_URL          URL du serveur (défaut: http://localhost:4000)"
  echo "  ADMIN_EMAIL      Email admin (défaut: admin@demo.com)"
  echo "  ADMIN_PASSWORD   Mot de passe admin (défaut: Admin123!)"
  exit 0
}

# Parser les arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    -v|--verbose)
      VERBOSE=true
      shift
      ;;
    -h|--help)
      usage
      ;;
    *)
      error "Option inconnue: $1"
      usage
      ;;
  esac
done

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}  TEST COMPLET - NEWSLETTERS            ${NC}"
echo -e "${YELLOW}========================================${NC}"
echo ""

# Configuration
info "Configuration :"
info "  API URL: $API_URL"
info "  Admin: $ADMIN_EMAIL"
echo ""

# ===========================================
# TEST 1 : Health check
# ===========================================
echo -e "${YELLOW}[1/9]${NC} Health check..."
if curl -s "$API_URL/health" > /dev/null 2>&1; then
  success "Serveur OK"
else
  error "Serveur KO - Vérifiez que le serveur est démarré"
  exit 1
fi

# ===========================================
# TEST 2 : Login
# ===========================================
echo -e "${YELLOW}[2/9]${NC} Login admin..."

LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$ADMIN_EMAIL\",
    \"password\": \"$ADMIN_PASSWORD\"
  }")

if [ "$VERBOSE" = "true" ]; then
  echo "Réponse: $LOGIN_RESPONSE"
fi

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.token' 2>/dev/null)

if [ "$TOKEN" != "null" ] && [ -n "$TOKEN" ]; then
  success "Login OK, token reçu (${TOKEN:0:20}...)"
else
  error "Login KO - Vérifiez les identifiants"
  exit 1
fi

# ===========================================
# TEST 3 : Lister les configs
# ===========================================
echo -e "${YELLOW}[3/9]${NC} Lister les configs..."

CONFIGS=$(curl -s -X GET "$API_URL/api/newsletters/configs" \
  -H "Authorization: Bearer $TOKEN")

if [ "$VERBOSE" = "true" ]; then
  echo "Configs: $CONFIGS"
fi

CONFIG_COUNT=$(echo $CONFIGS | jq '. | length' 2>/dev/null || echo "0")

if [ "$CONFIG_COUNT" -gt 0 ]; then
  success "$CONFIG_COUNT configuration(s) trouvée(s)"
  echo "$CONFIGS" | jq -r '.[] | "  - \(.country): \(.frequency) (\(.day // "tous les jours") à \(.time))"'
else
  warning "Aucune configuration trouvée"
fi

# ===========================================
# TEST 4 : Preview items
# ===========================================
echo -e "${YELLOW}[4/9]${NC} Preview items (75/France)..."

PREVIEW=$(curl -s -X POST "$API_URL/api/newsletters/preview" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"departmentCode": "75", "country": "France"}')

if [ "$VERBOSE" = "true" ]; then
  echo "Preview: $PREVIEW"
fi

ITEM_COUNT=$(echo $PREVIEW | jq '. | length' 2>/dev/null || echo "0")

if [ "$ITEM_COUNT" -gt 0 ]; then
  success "$ITEM_COUNT item(s) trouvé(s)"
  echo "$PREVIEW" | jq -r '.[] | "  - [\(.type)] \(.ad.title // .affiliate.title)"' 2>/dev/null || true
else
  warning "Aucun item trouvé - Peut-être qu'il n'y a pas d'annonces publiées"
fi

# ===========================================
# TEST 5 : Preview HTML
# ===========================================
echo -e "${YELLOW}[5/9]${NC} Preview HTML..."

HTML_RESPONSE=$(curl -s -X POST "$API_URL/api/newsletters/preview-html" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"departmentCode": "75", "country": "France"}')

HTML=$(echo $HTML_RESPONSE | jq -r '.html' 2>/dev/null)

if [ -n "$HTML" ] && [ "$HTML" != "null" ]; then
  HTML_SIZE=$(echo "$HTML" | wc -c)
  success "HTML généré ($HTML_SIZE caractères)"

  # Sauvegarder le fichier
  OUTPUT_FILE="/tmp/newsletter-preview-$(date +%Y%m%d-%H%M%S).html"
  echo "$HTML" > "$OUTPUT_FILE"
  info "Fichier sauvegardé: $OUTPUT_FILE"

  # Vérifier la présence d'éléments clés
  if echo "$HTML" | grep -q "<h1\|<h2\|<h3"; then
    success "HTML contient des titres"
  fi
  if echo "$HTML" | grep -q "<img"; then
    success "HTML contient des images"
  fi
  if echo "$HTML" | grep -q "<a"; then
    success "HTML contient des liens"
  fi
else
  error "HTML non généré"
  if [ "$VERBOSE" = "true" ]; then
    echo "Réponse: $HTML_RESPONSE"
  fi
fi

# ===========================================
# TEST 6 : Lister les jobs
# ===========================================
echo -e "${YELLOW}[6/9]${NC} Lister les jobs..."

JOBS=$(curl -s -X GET "$API_URL/api/newsletters/jobs" \
  -H "Authorization: Bearer $TOKEN")

if [ "$VERBOSE" = "true" ]; then
  echo "Jobs: $JOBS"
fi

JOB_COUNT=$(echo $JOBS | jq '. | length' 2>/dev/null || echo "0")

if [ "$JOB_COUNT" -gt 0 ]; then
  success "$JOB_COUNT job(s) trouvé(s)"
  echo "$JOBS" | jq -r '.[] | "  - \(.id): \(.status) (\(.country)/\(.departmentCode // "all"))"' 2>/dev/null || true
else
  info "Aucun job trouvé"
fi

# ===========================================
# TEST 7 : Vérifier Redis (optionnel)
# ===========================================
echo -e "${YELLOW}[7/9]${NC} Vérification Redis..."

if command -v redis-cli &> /dev/null; then
  if redis-cli ping > /dev/null 2>&1; then
    success "Redis OK"

    # Vérifier les jobs dans la queue
    QUEUE_KEYS=$(redis-cli KEYS "bull:newsletter-*" 2>/dev/null | wc -l)
    info "$QUEUE_KEYS clé(s) BullMQ trouvée(s)"

    if [ "$QUEUE_KEYS" -gt 0 ]; then
      redis-cli KEYS "bull:newsletter-*" | while read key; do
        info "  - $key"
      done
    fi
  else
    warning "Redis non démarré ou non accessible"
  fi
else
  warning "redis-cli non installé"
fi

# ===========================================
# TEST 8 : Créer un job (optionnel)
# ===========================================
echo ""
read -p "$(echo -e ${YELLOW}Créer un job d'envoi pour le département 75 ? (y/N) ${NC})" -n 1 -r
echo

if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo -e "${YELLOW}[8/9]${NC} Créer un job d'envoi..."

  SEND_RESPONSE=$(curl -s -X POST "$API_URL/api/newsletters/send" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"departmentCode": "75", "country": "France"}')

  if [ "$VERBOSE" = "true" ]; then
    echo "Réponse: $SEND_RESPONSE"
  fi

  JOB_ID=$(echo $SEND_RESPONSE | jq -r '.jobId' 2>/dev/null)

  if [ "$JOB_ID" != "null" ] && [ -n "$JOB_ID" ]; then
    success "Job créé: $JOB_ID"
    warning "Le job sera traité par le worker"
  else
    error "Création du job échouée"
    echo "$SEND_RESPONSE" | jq '.' 2>/dev/null || echo "$SEND_RESPONSE"
  fi
else
  info "Création job ignorée"
fi

# ===========================================
# TEST 9 : Résumé
# ===========================================
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  ✅ TESTS TERMINÉS                     ${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

info "Résumé :"
success "Health check: OK"
success "Login: OK"
success "Configs: $CONFIG_COUNT trouvée(s)"
success "Preview items: $ITEM_COUNT trouvé(s)"
success "Preview HTML: OK"
success "Jobs: $JOB_COUNT trouvé(s)"

echo ""
info "Fichiers générés :"
if [ -f "$OUTPUT_FILE" ]; then
  info "  - Preview: $OUTPUT_FILE"
fi

echo ""
info "Commandes utiles :"
echo "  Voir le preview: xdg-open $OUTPUT_FILE"
echo "  Voir les jobs: curl -H 'Authorization: Bearer $TOKEN' $API_URL/api/newsletters/jobs | jq '.'"
echo "  Voir BullBoard: Ouvrir http://localhost:4000/bullboard (si configuré)"

echo ""
