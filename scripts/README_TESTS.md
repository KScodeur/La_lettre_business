# 🧪 Tests - Workflow Newsletter

## 🚀 Test Rapide (Automatisé)

### Lancer tous les tests automatiquement:

```bash
cd /var/www/html/LLB-v2

# Lancer le script de test complet
./scripts/test-newsletter-workflow.sh
```

**Ce script teste:**
- ✅ Seed des données de test
- ✅ Démarrage du serveur
- ✅ Authentification admin
- ✅ Génération de preview
- ✅ Génération HTML
- ✅ Création de jobs
- ✅ Exports CSV

---

## 📚 Test Manuel (Étape par Étape)

### 1. Installer les données de test

```bash
# Seed Prisma
npx prisma db seed

# OU réinitialiser complètement
npx prisma migrate reset --force --skip-generate
npx prisma db seed
```

### 2. Démarrer les services

```bash
# Terminal 1: Serveur backend
cd server
npm run dev

# Terminal 2: Worker newsletter (optionnel)
npm run worker:newsletter

# Terminal 3: Redis (si pas déjà lancé)
redis-server
```

### 3. Tester via l'interface

1. **Se connecter en admin:**
   - URL: http://localhost:3000/login
   - Email: admin@demo.com
   - Password: Admin123!

2. **Aller dans Admin → Newsletters**
   - Vérifier que les configs sont présentes
   - Tester la génération de preview
   - Vérifier les jobs existants

3. **Créer une nouvelle newsletter**
   - Sélectionner département: 75
   - Sélectionner pays: FR
   - Cliquer sur "Générer la preview"

4. **Exporter le HTML**
   - Cliquer sur "Exporter HTML"
   - Vérifier le fichier généré

---

## 🔧 Tests API Individuels

### Preview API

```bash
# Obtenir un token admin
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@demo.com","password":"Admin123!"}' \
    | jq -r '.token')

# Test preview
curl -X GET "http://localhost:4000/api/newsletters/preview?department=75&country=FR" \
    -H "Authorization: Bearer $TOKEN" | jq
```

### Génération HTML

```bash
# Générer et télécharger le HTML
curl -X GET "http://localhost:4000/api/newsletters/preview-html?department=75&country=FR" \
    -H "Authorization: Bearer $TOKEN" \
    -o test-newsletter.html
```

### Création de Job

```bash
# Créer un job newsletter
curl -X POST "http://localhost:4000/api/newsletters/send" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "country": "FR",
        "department": "75",
        "scheduledAt": "2026-02-03T09:00:00Z"
    }' | jq
```

### Exports

```bash
# Export CSV abonnés
curl -X GET "http://localhost:4000/api/newsletters/export/subscribers" \
    -H "Authorization: Bearer $TOKEN" \
    -o subscribers.csv

# Vérifier
cat subscribers.csv
```

---

## 📊 Comptes de Test

| Role | Email | Password | Crédits |
|------|-------|----------|---------|
| Admin | admin@demo.com | Admin123! | 999 |
| Client 1 | client1@demo.com | Client123! | 20 |
| Client 2 | client2@demo.com | Client123! | 15 |

---

## ✅ Checklist de Validation

- [ ] Seed exécuté sans erreur
- [ ] Serveur démarre correctement
- [ ] Admin peut se connecter
- [ ] Page Newsletters s'affiche
- [ ] Preview se génère
- [ ] HTML est valide
- [ ] Job peut être créé
- [ ] Export CSV fonctionne
- [ ] Worker traite les jobs (si activé)

---

## 🐛 Dépannage

### Le seed échoue

```bash
# Réinitialiser complètement
npx prisma migrate reset --force --skip-generate
npx prisma db seed
```

### Le serveur ne démarre pas

```bash
# Vérifier les logs
cat logs/server.log

# Vérifier le port
lsof -i :4000
```

### Pas de preview générée

```bash
# Vérifier qu'il y a des annonces
npx prisma studio
# Ouvrir http://localhost:5555
# Vérifier la table "Ad"
```

### Worker ne traite pas les jobs

```bash
# Vérifier Redis
redis-cli ping
# Doit répondre: PONG

# Vérifier les queues
redis-cli
> KEYS bull:*
```

---

## 📖 Documentation Complète

Pour plus de détails, consultez:
- [Guide complet des tests](../docs/GUIDE_TEST_NEWSLETTER.md)
- [Documentation newsletters](../docs/EDITEUR_TEMPLATE_WYSIWYG.md)

---

**Dernière mise à jour:** 2026-02-02
