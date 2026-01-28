# Guide de Déploiement - LLB-v2 (Mode Développement avec Apache)

Ce guide explique comment déployer LLB-v2 sur un sous-domaine avec hot reload, sans Docker, en utilisant Apache.

---

## Prérequis

- **Linux** (Ubuntu/Debian recommandé)
- **Apache 2.4+**
- **Node.js 20+**
- **PostgreSQL 16**
- **PM2** (`npm install -g pm2`)
- **Redis** (optionnel, pour les queues)

---

## Étape 1: Activer les Modules Apache

```bash
# Activer les modules requis
sudo a2enmod ssl
sudo a2enmod proxy
sudo a2enmod proxy_http
sudo a2enmod proxy_wstunnel  # Pour WebSocket (Vite HMR)
sudo a2enmod rewrite
sudo a2enmod headers

# Redémarrer Apache
sudo systemctl restart apache2
```

---

## Étape 2: Configuration de la Base de Données

```bash
# Installer PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Créer la base de données et l'utilisateur
sudo -u postgres psql
```

```sql
-- Dans psql
CREATE USER business_letter WITH PASSWORD 'business_letter';
CREATE DATABASE business_letter OWNER business_letter;
GRANT ALL PRIVILEGES ON DATABASE business_letter TO business_letter;
\q
```

---

## Étape 3: Installer les Dépendances

```bash
# Aller dans le répertoire du projet
cd /var/www/html/LLB-v2

# Installer les dépendances frontend
npm install

# Installer les dépendances backend
cd server
npm install
cd ..
```

---

## Étape 4: Configuration de l'Environnement

```bash
# Copier et éditer le fichier .env
cp server/.env.development server/.env
nano server/.env
```

**Variables importantes à modifier:**
- `DATABASE_URL` - Vérifier la connexion PostgreSQL
- `JWT_SECRET` - Mettre une chaîne sécurisée (min 16 caractères)
- `CORS_ORIGIN` - Votre sous-domaine (ex: `https://llb2.example.com`)
- `STRIPE_SECRET_KEY` - Clés Stripe si vous utilisez les paiements

---

## Étape 5: Initialiser la Base de Données

```bash
# Générer le client Prisma
cd /var/www/html/LLB-v2/server
npx prisma generate

# Exécuter les migrations
npx prisma migrate deploy

# Charger les données initiales (seed)
npx prisma db seed
```

---

## Étape 6: Créer le Certificat SSL

```bash
# Créer le dossier pour les certificats
sudo mkdir -p /etc/ssl/private /etc/ssl/certs

# Créer le certificat auto-signé (pour le développement)
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/self-signed.key \
  -out /etc/ssl/certs/self-signed.crt \
  -subj "/C=FR/ST=State/L=City/O=Organization/CN=llb2.votre-domaine.com"

# Mettre les bonnes permissions
sudo chmod 600 /etc/ssl/private/self-signed.key
sudo chmod 644 /etc/ssl/certs/self-signed.crt
```

---

## Étape 7: Configuration Apache

```bash
# Copier la configuration Apache
sudo cp llb2-apache.conf /etc/apache2/sites-available/llb2.votre-domaine.com.conf

# Éditer le fichier pour remplacer "votre-domaine.com" par votre vrai domaine
sudo nano /etc/apache2/sites-available/llb2.votre-domaine.com.conf

# IMPORTANT: Remplacez toutes les occurrences de "votre-domaine.com"
# par votre véritable nom de domaine

# Activer le site
sudo a2ensite llb2.votre-domaine.com.conf

# Tester la configuration
sudo apache2ctl configtest

# Recharger Apache
sudo systemctl reload apache2
```

**Note:** Pour utiliser l'API sur le même domaine, décommentez la section `<IfModule proxy_module>` dans la configuration Apache.

---

## Étape 8: Démarrer l'Application

```bash
# Rendre les scripts exécutables
chmod +x start.sh stop.sh restart.sh

# Démarrer avec PM2
./start.sh
```

---

## Étape 9: Configurer le Sous-Domaine DNS

Ajouter un enregistrement DNS de type A:
```
llb2.votre-domaine.com.  A  VOTRE_IP_PUBLIQUE
```

---

## Hot Reload - Modifications en Temps Réel

### Frontend (Vite)
- Les modifications du code frontend sont **automatiquement** visibles dans le navigateur
- Vite rafraîchit la page automatiquement via WebSocket
- Aucune action nécessaire

### Backend (ts-node-dev)
- Les modifications du code backend déclenchent un **redémarrage automatique**
- Disponible après ~2-3 secondes
- Vérifiez avec `pm2 logs llb2-backend`

### Base de Données
```bash
# Après modification du schema.prisma
cd /var/www/html/LLB-v2/server
npx prisma migrate dev --name nom_de_votre_migration
```

---

## Commandes Utiles

```bash
# Voir le statut des services
pm2 status

# Voir les logs en temps réel
pm2 logs

# Logs d'un service spécifique
pm2 logs llb2-frontend
pm2 logs llb2-backend

# Redémarrer les services
./restart.sh
# ou
pm2 restart all

# Arrêter les services
./stop.sh

# Monitor en temps réel
pm2 monit

# Redémarrer après modification du schema Prisma
cd /var/www/html/LLB-v2/server
npx prisma generate
pm2 restart llb2-backend
```

---

## Démarrage Automatique au Boot

PM2 gère automatiquement le redémarrage au boot. Pour activer:

```bash
pm2 startup
# Suivre les instructions affichées (copier-coller la commande)
pm2 save
```

---

## Mise à jour du Code

Après avoir `git pull` les dernières modifications:

```bash
# Mettre à jour les dépendances si package.json a changé
npm install
cd server && npm install && cd ..

# Si le schéma Prisma a changé
cd server
npx prisma migrate deploy
npx prisma generate
cd ..

# Redémarrer les services
./restart.sh
```

---

## Configuration API Alternative (Sous-domaine séparé)

Si vous préférez séparer l'API sur son propre sous-domaine:

### 1. Créer un VirtualHost pour l'API

Créer `/etc/apache2/sites-available/api.llb2.votre-domaine.com.conf`:

```apache
<VirtualHost *:80>
    ServerName api.llb2.votre-domaine.com
    Redirect permanent / https://api.llb2.votre-domaine.com/
</VirtualHost>

<VirtualHost *:443>
    ServerName api.llb2.votre-domaine.com

    SSLEngine on
    SSLCertificateFile /etc/ssl/certs/self-signed.crt
    SSLCertificateKeyFile /etc/ssl/private/self-signed.key

    ErrorLog ${APACHE_LOG_DIR}/api-llb2-error.log
    CustomLog ${APACHE_LOG_DIR}/api-llb2-access.log combined

    # Proxy vers le backend
    ProxyPreserveHost On
    ProxyPass / http://127.0.0.1:4000/
    ProxyPassReverse / http://127.0.0.1:4000/

    # CORS Headers
    Header always set Access-Control-Allow-Origin "https://llb2.votre-domaine.com"
    Header always set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"
    Header always set Access-Control-Allow-Headers "Authorization, Content-Type"
    Header always set Access-Control-Allow-Credentials "true"

    LimitRequestBody 10485760
</VirtualHost>
```

### 2. Activer le site

```bash
sudo a2ensite api.llb2.votre-domaine.com.conf
sudo systemctl reload apache2
```

### 3. Mettre à jour la variable d'environnement frontend

Dans `ecosystem.config.js`:
```javascript
VITE_API_URL: 'https://api.llb2.votre-domaine.com',
```

---

## Dépannage

### L'application ne démarre pas
```bash
# Vérifier les logs
pm2 logs

# Vérifier si les ports sont déjà utilisés
sudo lsof -i :5173  # Frontend
sudo lsof -i :4000  # Backend
```

### Erreur de connexion à la base de données
```bash
# Vérifier que PostgreSQL tourne
sudo systemctl status postgresql

# Vérifier la connexion
psql -h localhost -U business_letter -d business_letter
```

### Erreur Apache 502/503
```bash
# Vérifier que les services PM2 tournent
pm2 status

# Vérifier les logs Apache
sudo tail -f /var/log/apache2/llb2-error.log

# Vérifier la configuration Apache
sudo apache2ctl configtest
```

### Hot reload ne fonctionne pas
```bash
# Vérifier que Vite est en mode dev
pm2 logs llb2-frontend | grep "VITE"

# Vérifier que le module proxy_wstunnel est activé
sudo apache2ctl -M | grep proxy_wstunnel

# Vérifier les logs Apache pour les erreurs WebSocket
sudo tail -f /var/log/apache2/llb2-error.log | grep -i websocket
```

### Certificat SSL non trusté (navigateur)
C'est normal avec un certificat auto-signé. Acceptez l'avertissement de sécurité du navigateur.

Pour un certificat gratuit avec Let's Encrypt:
```bash
sudo apt install certbot python3-certbot-apache
sudo certbot --apache -d llb2.votre-domaine.com
```

---

## URLs Après Déploiement

- **Application**: `https://llb2.votre-domaine.com`
- **API** (même domaine): `https://llb2.votre-domaine.com/api`
- **API** (sous-domaine séparé): `https://api.llb2.votre-domaine.com`
- **Admin**: `https://llb2.votre-domaine.com/admin`

Comptes par défaut (après seed):
- **Admin**: `admin@demo.com` / `Admin123!`

---

## Sécurité pour la Production

Avant de passer en production:

1. **Utiliser Let's Encrypt** pour les certificats SSL:
   ```bash
   sudo apt install certbot python3-certbot-apache
   sudo certbot --apache -d llb2.votre-domaine.com
   ```

2. **Modifier le mot de passe admin par défaut**

3. **Changer le JWT_SECRET** dans `.env`

4. **Utiliser des clés Stripe production** (pas de clés test)

5. **Activer le firewall**:
   ```bash
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

6. **Désactiver l'affichage des erreurs en production**
   - Changer `NODE_ENV=production` dans `ecosystem.config.js`
   - Changer `LOG_LEVEL=info` dans `.env`

---

## Ajustements Performance

Si l'application est utilisée par plusieurs personnes en même temps:

1. **Augmenter la mémoire PM2**:
   ```javascript
   max_memory_restart: '1G',  // au lieu de 500M
   ```

2. **Utiliser le mode cluster** (plusieurs instances):
   ```javascript
   instances: 'max',  // ou un nombre fixe comme 2
   exec_mode: 'cluster',
   ```

---

*Document généré le 21/01/2026*
1- dev2https://dev.business-newsletter.com/
2- base de données : 
DB_CONNECTION=pgsql
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=business_letter
DB_USERNAME=postgres
DB_PASSWORD=PassWord@1137
3- un certificat SSL Let's Encrypt (HTTPS valide)