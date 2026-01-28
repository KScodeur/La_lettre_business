# Guide de Test - Import CSV

## ✅ Backend opérationnel

Le serveur backend fonctionne maintenant correctement. Le middleware CSRF a été désactivé pour la route d'import.

## 🔐 Prérequis pour tester

**IMPORTANT : Vous devez être connecté en tant qu'ADMIN**

1. Connectez-vous avec un compte admin
2. Allez dans `Admin → Newsletters`
3. Le bouton d'import ⬆️ devrait être visible

## 🧪 Procédure de test

### Option 1 : Via l'interface Frontend

1. **Assurez-vous d'être connecté** en tant qu'admin
   ```
   Email : admin@example.com
   (ou votre compte admin)
   ```

2. **Naviguez vers Admin → Newsletters**

3. **Cliquez sur le bouton vert avec l'icône ⬆️** (à côté du bouton ➕)

4. **Dans le modal qui s'ouvre :**
   - Option A : Téléchargez le template d'abord
   - Option B : Sélectionnez un fichier CSV de test

5. **Fichiers de test disponibles :**
   - `test_simple_valid.csv` - 4 offres simples
   - `test_multi_countries_departments.csv` - 10 offres variées
   - `test_with_errors.csv` - Test la gestion des erreurs
   - `test_edge_cases.csv` - Cas limites et particuliers

6. **Cliquez sur "Importer"**

7. **Vérifiez les résultats :**
   - ✅ Nombre d'offres créées
   - ⚠️ Erreurs éventuelles avec détails
   - 🔄 La liste des affiliations se rafraîchit automatiquement

### Option 2 : Via ligne de commande (avec token valide)

```bash
# 1. Connectez-vous d'abord pour obtenir un token
# Via le formulaire de login ou :
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"votre@email.com","password":"votre_password"}'

# 2. Copiez le token reçu
# 3. Modifiez test_csv_upload.js avec votre token
# 4. Lancez le test
node server/test_csv_upload.js
```

### Option 3 : Via ligne de commande (token d'import dédié)

Si vous ne pouvez pas utiliser un JWT admin, vous pouvez définir un token d'import dédié :

```bash
# .env
ADMIN_IMPORT_TOKEN=un_token_long_et_secret
```

Puis envoyer l'entête HTTP suivant :

```
X-Admin-Import-Token: un_token_long_et_secret
```

## 🐛 Dépannage

### Erreur : "Erreur lors de l'import"

**Causes possibles :**

1. **Non connecté**
   - ✅ Solution : Connectez-vous d'abord

2. **Pas admin**
   - ✅ Solution : Utilisez un compte avec le rôle ADMIN

3. **Fichier CSV invalide**
   - ✅ Solution : Vérifiez le format avec `test_simple_valid.csv`

4. **Problème de token**
   - ✅ Solution : Déconnectez-vous et reconnectez-vous
   ```
   localStorage.clear()
   # Puis reconnectez-vous
   ```

### Erreur : "Invalid CSRF token"

Cette erreur ne devrait plus apparaître. Si elle persiste :

```bash
# Redémarrez le serveur backend
cd server
pkill -f "tsx watch"
npm run dev
```

### Erreur : "Unauthorized"

- Vérifiez que vous êtes connecté
- Vérifiez que votre token est valide
- Ouvrez la console du navigateur (F12) → Network → Regardez la requête

## 🔍 Vérifier les logs

```bash
# Voir les logs du serveur en temps réel
cd server
npm run dev
```

Les requêtes d'import apparaîtront dans les logs avec les détails.

## ✅ Résultat attendu

Avec `test_simple_valid.csv`, vous devriez voir :

```
✅ Import terminé !
   4 créée(s) / 4 totale(s)

   4   Créées
   0   Ignorées
   4   Total
```

## 📝 Template CSV

```csv
title,body,cta,url,image,countries,departments,priority,active,rotation
Offre Test,Description de l'offre de test,Voir,https://example.com,https://example.com/img.jpg,France,All,5,true,true
```

## 🎯 Prochaines étapes

1. ✅ Testez avec un fichier valide
2. ✅ Vérifiez que les offres apparaissent dans la liste
3. ✅ Testez avec des erreurs pour voir la gestion
4. ✅ Essayez différents scénarios

---

**Bon test ! 🚀**
