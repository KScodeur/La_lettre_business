#!/bin/bash

# Script de test complet pour les newsletters
# Ce script teste toutes les fonctionnalités liées aux newsletters

BASE_URL="https://dev3.business-newsletter.com"
API_URL="$BASE_URL/api"

echo "=========================================="
echo "TEST COMPLET DES NEWSLETTERS"
echo "=========================================="
echo ""

# Couleurs pour le output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Compteurs
TESTS_PASSED=0
TESTS_FAILED=0

# Fonction de test
test_endpoint() {
    local test_name="$1"
    local endpoint="$2"
    local method="${3:-GET}"
    local data="${4:-}"
    local token="$5"

    echo -n "Testing: $test_name... "

    if [ -n "$data" ]; then
        if [ -n "$token" ]; then
            response=$(curl -s -X "$method" "$API_URL$endpoint" \
                -H "Authorization: Bearer $token" \
                -H "Content-Type: application/json" \
                -d "$data" \
                -w "\n%{http_code}")
        else
            response=$(curl -s -X "$method" "$API_URL$endpoint" \
                -H "Content-Type: application/json" \
                -d "$data" \
                -w "\n%{http_code}")
        fi
    else
        if [ -n "$token" ]; then
            response=$(curl -s -X "$method" "$API_URL$endpoint" \
                -H "Authorization: Bearer $token" \
                -w "\n%{http_code}")
        else
            response=$(curl -s -X "$method" "$API_URL$endpoint" \
                -w "\n%{http_code}")
        fi
    fi

    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')

    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}✓ PASS${NC} (HTTP $http_code)"
        ((TESTS_PASSED++))
        echo "  Response: $(echo "$body" | head -c 100)..."
    else
        echo -e "${RED}✗ FAIL${NC} (HTTP $http_code)"
        ((TESTS_FAILED++))
        echo "  Response: $body"
    fi
    echo ""
}

# Générer un token admin
echo "1. Génération du token admin..."
# Utiliser JWT_SECRET depuis l'environnement ou une valeur de test par défaut
JWT_SECRET="${JWT_SECRET:-test-secret-for-development-only-min-16-chars}"
export JWT_SECRET

ADMIN_DATA=$(node -e "
import('@prisma/client').then(async ({ PrismaClient }) => {
  const prisma = new PrismaClient();
  const user = await prisma.user.findFirst({ where: { role: 'ADMIN' }});
  if (user) {
    const jwt = (await import('jsonwebtoken')).default;
    const token = jwt.sign(
      { sub: user.id, role: 'ADMIN' },
      process.env.JWT_SECRET || 'test-secret-for-development-only-min-16-chars',
      { expiresIn: '1h' }
    );
    console.log(token);
  }
  await prisma.\$disconnect();
}).catch(console.error);
" 2>&1)

ADMIN_TOKEN=$(echo "$ADMIN_DATA" | grep -E "eyJ" | head -1)

if [ -z "$ADMIN_TOKEN" ]; then
    echo -e "${RED}Impossible de générer le token admin${NC}"
    exit 1
fi

echo -e "${GREEN}Token admin généré${NC}"
echo ""

# ============================================================
// TEST 1: Configuration des newsletters
// ============================================================
echo "=========================================="
echo "2. TESTS DES CONFIGURATIONS"
echo "=========================================="
echo ""

test_endpoint "Lister les configs de newsletters" "/newsletters/configs" "GET" "" "$ADMIN_TOKEN"

test_endpoint "Récupérer une config spécifique" "/newsletters/configs/test-config-fr-daily" "GET" "" "$ADMIN_TOKEN"

test_endpoint "Mettre à jour une config (fréquence)" "/newsletters/configs/test-config-fr-daily" "PATCH" '{"frequency":"daily","day":null,"time":"09:00","timezone":"Europe/Paris","active":true}' "$ADMIN_TOKEN"

# ============================================================
// TEST 3: Prévisualisation
// ============================================================
echo "=========================================="
echo "3. TESTS DE PRÉVISUALISATION"
echo "=========================================="
echo ""

test_endpoint "Prévisualiser les items (75)" "/newsletters/preview" "POST" '{"departmentCode":"75","country":"FR"}' "$ADMIN_TOKEN"

test_endpoint "Prévisualiser le HTML (75)" "/newsletters/preview-html" "POST" '{"departmentCode":"75","country":"FR"}' "$ADMIN_TOKEN"

# ============================================================
// TEST 4: Jobs de newsletter
// ============================================================
echo "=========================================="
echo "4. TESTS DES JOBS"
echo "=========================================="
echo ""

test_endpoint "Lister les jobs" "/newsletters/jobs" "GET" "" "$ADMIN_TOKEN"

# Récupérer un job ID si possible
JOB_ID=$(curl -s "$API_URL/newsletters/jobs" -H "Authorization: Bearer $ADMIN_TOKEN" | node -e "
const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
if (Array.isArray(data) && data.length > 0) {
  console.log(data[0].id);
}
" 2>&1 | grep -v "undefined")

if [ -n "$JOB_ID" ]; then
    test_endpoint "Récupérer le HTML d'un job" "/newsletters/jobs/$JOB_ID/html" "GET" "" "$ADMIN_TOKEN"
    test_endpoint "Exporter un job en HTML" "/newsletters/jobs/$JOB_ID/export" "GET" "" "$ADMIN_TOKEN"
else
    echo -e "${YELLOW}Aucun job trouvé pour les tests de HTML/export${NC}"
fi

# ============================================================
// TEST 5: Templates
// ============================================================
echo "=========================================="
echo "5. TESTS DES TEMPLATES"
echo "=========================================="
echo ""

test_endpoint "Lister les templates" "/templates" "GET" "" "$ADMIN_TOKEN"

test_endpoint "Récupérer le template actif" "/templates/active" "GET" "" "$ADMIN_TOKEN"

# ============================================================
// TEST 6: Tests avec data de test
// ============================================================
echo "=========================================="
echo "6. TESTS AVEC DONNÉES DE TEST"
echo "=========================================="
echo ""

# Test avec différents départements
for dept in "69" "13" "31" "33" "06"; do
    test_endpoint "Prévisualiser pour département $dept" "/newsletters/preview" "POST" "{\"departmentCode\":\"$dept\",\"country\":\"FR\"}" "$ADMIN_TOKEN"
done

# Test avec Belgique
test_endpoint "Prévisualiser pour BE/Bruxelles" "/newsletters/preview" "POST" '{"departmentCode":"BRU","country":"BE"}' "$ADMIN_TOKEN"

# ============================================================
// RÉSUMÉ
// ============================================================
echo "=========================================="
echo "RÉSUMÉ DES TESTS"
echo "=========================================="
echo ""
echo -e "Tests réussis: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Tests échoués: ${RED}$TESTS_FAILED${NC}"
echo "Total: $((TESTS_PASSED + TESTS_FAILED))"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ Tous les tests sont passés !${NC}"
    exit 0
else
    echo -e "${RED}✗ Certains tests ont échoué${NC}"
    exit 1
fi
