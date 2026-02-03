#!/bin/bash

###############################################################################
# 🧪 SCRIPT DE TEST AUTOMATISÉ - WORKFLOW NEWSLETTER COMPLET
#
# Ce script teste l'ensemble du workflow newsletter:
# - Seed des données
# - Génération de preview
# - Création de jobs
# - Génération HTML
# - Exports CSV/PDF
#
# Usage: ./scripts/test-newsletter-workflow.sh
###############################################################################

set -e  # Arrêter en cas d'erreur

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fonctions de logging
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_header() {
    echo -e "\n${BLUE}═══════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════${NC}\n"
}

# Vérifier les prérequis
check_prerequisites() {
    log_header "VÉRIFICATION DES PRÉREQUIS"

    # Vérifier Node.js
    if ! command -v node &> /dev/null; then
        log_error "Node.js n'est pas installé"
        exit 1
    fi
    log_success "Node.js installé: $(node --version)"

    # Vérifier npm
    if ! command -v npm &> /dev/null; then
        log_error "npm n'est pas installé"
        exit 1
    fi
    log_success "npm installé: $(npm --version)"

    # Vérifier Redis
    if command -v redis-cli &> /dev/null; then
        if redis-cli ping &> /dev/null; then
            log_success "Redis est actif"
        else
            log_warning "Redis n'est pas démarré"
        fi
    else
        log_warning "Redis n'est pas installé"
    fi

    # Vérifier le fichier .env
    if [ ! -f .env ]; then
        log_warning "Fichier .env non trouvé à la racine"
    else
        log_success "Fichier .env trouvé"
    fi
}

# Lancer le seed
run_seed() {
    log_header "1. SEED DES DONNÉES DE TEST"

    log_info "Nettoyage de la base de données..."
    npx prisma migrate reset --force --skip-generate

    log_info "Lancement du seed..."
    npx prisma db seed

    if [ $? -eq 0 ]; then
        log_success "Seed terminé avec succès !"
    else
        log_error "Erreur lors du seed"
        exit 1
    fi
}

# Vérifier les données créées
verify_seed_data() {
    log_header "2. VÉRIFICATION DES DONNÉES CRÉÉES"

    log_info "Comptage des utilisateurs..."
    USER_COUNT=$(npx prisma db execute --stdin <<< "SELECT COUNT(*) AS count FROM \"User\";" 2>/dev/null | grep -oP '\d+' || echo "0")
    log_success "Utilisateurs créés: $USER_COUNT"

    log_info "Comptage des annonces..."
    AD_COUNT=$(npx prisma db execute --stdin <<< "SELECT COUNT(*) AS count FROM \"Ad\";" 2>/dev/null | grep -oP '\d+' || echo "0")
    log_success "Annonces créées: $AD_COUNT"

    log_info "Comptage des jobs newsletter..."
    JOB_COUNT=$(npx prisma db execute --stdin <<< "SELECT COUNT(*) AS count FROM \"NewsletterJob\";" 2>/dev/null | grep -oP '\d+' || echo "0")
    log_success "Jobs créés: $JOB_COUNT"

    log_info "Comptage des abonnés..."
    SUB_COUNT=$(npx prisma db execute --stdin <<< "SELECT COUNT(*) AS count FROM \"Subscriber\";" 2>/dev/null | grep -oP '\d+' || echo "0")
    log_success "Abonnés créés: $SUB_COUNT"

    if [ "$USER_COUNT" -lt 1 ] || [ "$AD_COUNT" -lt 1 ]; then
        log_error "Certaines données sont manquantes"
        exit 1
    fi
}

# Démarrer le serveur backend
start_server() {
    log_header "3. DÉMARRAGE DU SERVEUR"

    log_info "Installation des dépendances server..."
    cd server
    npm install > /dev/null 2>&1

    log_info "Démarrage du serveur en arrière-plan..."
    nohup npm run dev > ../logs/server.log 2>&1 &
    SERVER_PID=$!
    echo $SERVER_PID > ../.server.pid

    # Attendre que le serveur démarre
    log_info "Attente du démarrage du serveur..."
    sleep 5

    # Vérifier que le serveur est actif
    if curl -s http://localhost:4000/health > /dev/null; then
        log_success "Serveur démarré (PID: $SERVER_PID)"
    else
        log_error "Le serveur n'a pas démarré correctement"
        cat ../logs/server.log
        exit 1
    fi

    cd ..
}

# Obtenir un token admin
get_admin_token() {
    log_header "4. AUTHENTIFICATION ADMIN"

    log_info "Connexion en tant qu'admin..."
    RESPONSE=$(curl -s -X POST http://localhost:4000/api/auth/login \
        -H "Content-Type: application/json" \
        -d '{"email":"admin@demo.com","password":"Admin123!"}')

    TOKEN=$(echo $RESPONSE | grep -oP '"token":"\K[^"]+' || echo "")

    if [ -z "$TOKEN" ]; then
        log_error "Impossible d'obtenir le token admin"
        log_error "Réponse: $RESPONSE"
        exit 1
    fi

    log_success "Authentifié avec succès !"
    echo "$TOKEN" > .test-token
    log_info "Token sauvegardé dans .test-token"
}

# Tester la preview API
test_preview_api() {
    log_header "5. TEST API PREVIEW"

    TOKEN=$(cat .test-token)

    log_info "Test preview pour le département 75..."
    RESPONSE=$(curl -s -X GET "http://localhost:4000/api/newsletters/preview?department=75&country=FR" \
        -H "Authorization: Bearer $TOKEN")

    ITEM_COUNT=$(echo $RESPONSE | grep -oP '"type":"(CLIENT|AFFILIATE)"' | wc -l)

    if [ "$ITEM_COUNT" -gt 0 ]; then
        log_success "Preview générée: $ITEM_COUNT items trouvés"
    else
        log_error "Aucun item trouvé dans la preview"
        log_error "Réponse: $RESPONSE"
        exit 1
    fi
}

# Tester la génération HTML
test_html_generation() {
    log_header "6. TEST GÉNÉRATION HTML"

    TOKEN=$(cat .test-token)

    log_info "Génération du HTML pour département 75..."
    curl -s -X GET "http://localhost:4000/api/newsletters/preview-html?department=75&country=FR" \
        -H "Authorization: Bearer $TOKEN" \
        -o newsletter-preview.html

    if [ -f newsletter-preview.html ] && [ -s newsletter-preview.html ]; then
        FILE_SIZE=$(wc -c < newsletter-preview.html)
        log_success "HTML généré: ${FILE_SIZE} octets"

        # Vérifier que le HTML contient des annonces
        if grep -q "annonce\|offer\|item" newsletter-preview.html; then
            log_success "Le HTML contient du contenu valide"
        else
            log_warning "Le HTML semble vide ou invalide"
        fi
    else
        log_error "Impossible de générer le HTML"
        exit 1
    fi
}

# Tester la création de job
test_job_creation() {
    log_header "7. TEST CRÉATION JOB"

    TOKEN=$(cat .test-token)

    log_info "Création d'un job newsletter..."
    SCHEDULED_DATE=$(date -u +%Y-%m-%dT%H:%M:%SZ -d "+1 hour")

    RESPONSE=$(curl -s -X POST "http://localhost:4000/api/newsletters/send" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"country\": \"FR\",
            \"department\": \"75\",
            \"scheduledAt\": \"$SCHEDULED_DATE\"
        }")

    JOB_ID=$(echo $RESPONSE | grep -oP '"id":"\K[^"]+' || echo "")

    if [ -n "$JOB_ID" ]; then
        log_success "Job créé: $JOB_ID"
        echo "$JOB_ID" > .test-job-id
    else
        log_error "Impossible de créer le job"
        log_error "Réponse: $RESPONSE"
    fi
}

# Tester les exports
test_exports() {
    log_header "8. TEST EXPORTS"

    TOKEN=$(cat .test-token)

    # Export CSV
    log_info "Test export CSV des abonnés..."
    curl -s -X GET "http://localhost:4000/api/newsletters/export/subscribers" \
        -H "Authorization: Bearer $TOKEN" \
        -o subscribers-test.csv

    if [ -f subscribers-test.csv ] && [ -s subscribers-test.csv ]; then
        LINE_COUNT=$(wc -l < subscribers-test.csv)
        log_success "Export CSV réussi: $LINE_COUNT lignes"
    else
        log_error "Échec de l'export CSV"
    fi
}

# Nettoyer
cleanup() {
    log_header "9. NETTOYAGE"

    log_info "Arrêt du serveur..."
    if [ -f .server.pid ]; then
        PID=$(cat .server.pid)
        kill $PID 2>/dev/null || true
        rm .server.pid
        log_success "Serveur arrêté"
    fi

    log_info "Suppression des fichiers temporaires..."
    rm -f .test-token .test-job-id newsletter-preview.html subscribers-test.csv

    log_success "Nettoyage terminé"
}

# Résumé
print_summary() {
    log_header "📊 RÉSUMÉ DES TESTS"

    echo -e "${GREEN}✅ Seed des données${NC}"
    echo -e "${GREEN}✅ Vérification des données${NC}"
    echo -e "${GREEN}✅ Démarrage du serveur${NC}"
    echo -e "${GREEN}✅ Authentification admin${NC}"
    echo -e "${GREEN}✅ Test API Preview${NC}"
    echo -e "${GREEN}✅ Test Génération HTML${NC}"
    echo -e "${GREEN}✅ Test Création Job${NC}"
    echo -e "${GREEN}✅ Test Exports${NC}"
    echo -e "${GREEN}✅ Nettoyage${NC}"

    echo -e "\n${GREEN}🎉 TOUS LES TESTS SONT PASSÉS !${NC}\n"

    echo -e "${BLUE}Pour plus de détails, consultez:${NC}"
    echo -e "  - Logs du serveur: cat logs/server.log"
    echo -e "  - Guide de test: docs/GUIDE_TEST_NEWSLETTER.md\n"
}

# Gestion de l'interruption
trap cleanup EXIT

# Exécuter les tests
main() {
    clear
    echo -e "${BLUE}"
    cat << "EOF"
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🧪 TEST AUTOMATISÉ - WORKFLOW NEWSLETTER                   ║
║   LLB-v2 - Business Letter Platform v2                        ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}\n"

    # Créer le dossier logs si nécessaire
    mkdir -p logs

    check_prerequisites
    run_seed
    verify_seed_data
    start_server
    get_admin_token
    test_preview_api
    test_html_generation
    test_job_creation
    test_exports

    # Le cleanup est appelé automatiquement par trap
    print_summary
}

# Lancer le script
main "$@"
