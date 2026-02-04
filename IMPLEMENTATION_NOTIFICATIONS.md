# 📱 Guide d'Implémentation - Système de Notifications

**Pour développeur**

---

## 📋 Table des matières

1. [État actuel](#état-actuel)
2. [Ce qui reste à faire](#ce-qui-reste-à-faire)
3. [Architecture cible](#architecture-cible)
4. [Implétation étape par étape](#implémentation-étape-par-étape)
5. [Fichiers à modifier](#fichiers-à-modifier)
6. [Code à copier-coller](#code-à-copier-coller)

---

## 🎯 État actuel

### ✅ Ce qui est déjà fait

Le système de notifications **browser** est déjà implémenté dans :

#### 1. **`services/notificationService.ts`** (Service complet)
```typescript
// Méthodes disponibles :
- requestPermission()     // Demander la permission au navigateur
- checkPermission()         // Vérifier si la permission est accordée
- send(title, body)         // Envoyer une notification
- adPublished(title)        // Notification : annonce publiée
- adApproved(title)         // Notification : annonce approuvée
- adRejected(title)         // Notification : annonce refusée
- adPending(title)          // Notification : annonce en attente
- newsletterSent()          // Notification : newsletter envoyée
- paymentSuccess()          // Notification : paiement validé
- creditsLow()             // Notification : crédits faibles
- creditsPurchased()       // Notification : crédits achetés
- newPendingAd()           // Notification : nouvelle annonce à modérer
- genericSuccess/Error()    // Notifications génériques
```

#### 2. **Notifications déjà intégrées**

| Fichier | Événement | Notification envoyée |
|--------|-----------|----------------------|
| `CreateAd.tsx` | Création d'annonce | `adPending()` + `creditsLow()` |
| `CreateAd.tsx` | Mise à jour d'annonce | `adPublished()` |
| `AdminModeration.tsx` | Approbation annonce | `adApproved()` |
| `AdminModeration.tsx` | Refus annonce | `adRejected()` |
| `AdminNewsletters.tsx` | Template créé/mis à jour | `genericSuccess()` |
| `Pricing.tsx` | Paiement validé | `creditsPurchased()` |
| `Dashboard.tsx` | Crédits ≤ 3 | `creditsLow()` (vérif auto) |

#### 3. **Bannière de permission** (`Dashboard.tsx`)
- Bannière bleue qui s'affiche au premier chargement
- Propose d'activer les notifications
- Bouton "Activer" qui appelle `notificationService.requestPermission()`

---

## 🚧 Ce qui reste à faire

### ❌ Le panel dropdown de l'icône Bell

L'icône de notification existe dans `components/Layout.tsx` (ligne 247-250) mais elle est **incomplète** :

```typescript
<button className="relative p-2 text-slate-500 hover:text-primary transition">
  <Bell className="w-6 h-6" />
  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
</button>
```

**Problèmes :**
- ❌ Aucun onClick
- ❌ Badge rouge fixe (pas dynamique)
- ❌ Pas de dropdown/panel
- ❌ Pas d'historique des notifications

---

## 🎨 Architecture cible

### Comportement attendu

```
┌─────────────────────────────────────────────────────────────┐
│  [🔔] ← Clic                                          👤  │
│                                                             │
│  ↓ Dropdown s'ouvre                                         │
│                                                             │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ 📬 Notifications (3)                       [✕ Tout lire] │ │
│  ├─────────────────────────────────────────────────────────┤ │
│  │                                                    │ │
│  │ 📗 Aujourd'hui                                           │ │
│  │  ┌───────────────────────────────────────────────────┐ │ │
│  │  │ ✅ Annonce publiée                            │ │ │
│  │  │ "Votre annonce est maintenant en ligne"           │ │ │
│  │  │ Il y a 2 min                             [✕] [→] │ │ │
│  │  └───────────────────────────────────────────────────┘ │ │
│  │                                                         │ │
│  │  ┌───────────────────────────────────────────────────┐ │ │
│  │  │ ⚠️ Crédits faibles                             │ │ │
│  │  │ "Il ne vous reste que 2 crédit(s)"                │ │ │
│  │  │ Il y a 1 h                               [✕] [→] │ │ │
│  │  └───────────────────────────────────────────────────┘ │ │
│  │                                                         │ │
│  │  ┌───────────────────────────────────────────────────┐ │ │
│  │  │ ✅ Paiement validé                             │ │ │
│  │  │ "+10 crédits ajoutés"                             │ │ │
│  │  │ Hier à 14h30                              [✕] [→] │ │ │
│  │  └───────────────────────────────────────────────────┘ │ │
│  │                                                         │ │
│  │  [Voir toutes les notifications]                       │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Implémentation étape par étape

### Étape 1 : Créer le gestionnaire de notifications

**Fichier :** `services/notificationManager.ts` (nouveau fichier)

Ce service va gérer :
- Le stockage des notifications (localStorage)
- Ajout, marquer comme lu, supprimer
- Compter les non-lues

### Étape 2 : Créer le composant NotificationPanel

**Fichier :** `components/NotificationPanel.tsx` (nouveau fichier)

Ce composant affiche :
- Liste des notifications groupées par date
- Bouton "Tout marquer comme lu"
- Liens vers les pages concernées
- Icônes selon le type de notification

### Étape 3 : Modifier Layout.tsx

**Fichier :** `components/Layout.tsx`

Modifications à apporter :
1. Importer `notificationManager`
2. Importer le composant `NotificationPanel`
3. Ajouter l'état pour le dropdown
4. Rendre le badge dynamique
5. Ajouter le onClick sur l'icône Bell
6. Intégrer le composant NotificationPanel
7. Écouter l'événement personnalisé `notifications-updated`

### Étape 4 : Connecter notificationService au notificationManager

À chaque fois que `notificationService.send()` est appelé, il faut aussi appeler `notificationManager.add()` pour stocker la notification.

---

## 📂 Fichiers à modifier/créer

### Nouveaux fichiers à créer

```
services/notificationManager.ts      ← Gestionnaire de notifications
components/NotificationPanel.tsx     ← Panel dropdown
```

### Fichiers à modifier

```
components/Layout.tsx                  ← Ajouter le panel et le badge dynamique
services/notificationService.ts      ← Ajouter appel à notificationManager
```

---

## 💻 Code à copier-coller

### 1. Créer `services/notificationManager.ts`

```typescript
// services/notificationManager.ts

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  read: boolean;
  createdAt: Date;
  link?: string;
}

const NOTIFICATIONS_KEY = 'app_notifications';
const MAX_NOTIFICATIONS = 50;

export const notificationManager = {
  getAll: (): AppNotification[] => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(NOTIFICATIONS_KEY);
      if (!stored) return [];
      return JSON.parse(stored).map((n: any) => ({
        ...n,
        createdAt: new Date(n.createdAt),
      }));
    } catch {
      return [];
    }
  },

  add: (notification: Omit<AppNotification, 'id' | 'read' | 'createdAt'>): void => {
    if (typeof window === 'undefined') return;

    const notifications = notificationManager.getAll();
    const newNotification: AppNotification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      read: false,
      createdAt: new Date(),
    };

    const updated = [newNotification, ...notifications].slice(0, MAX_NOTIFICATIONS);

    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (error) {
      console.error('Failed to save notification:', error);
    }
  },

  markAsRead: (id: string): void => {
    const notifications = notificationManager.getAll();
    const updated = notifications.map(n => n.id === id ? { ...n, read: true } : n);

    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  },

  markAllAsRead: (): void => {
    const notifications = notificationManager.getAll();
    const updated = notifications.map(n => ({ ...n, read: true }));

    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  },

  delete: (id: string): void => {
    const notifications = notificationManager.getAll();
    const updated = notifications.filter(n => n.id !== id);

    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  },

  deleteAll: (): void => {
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([]));
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (error) {
      console.error('Failed to delete all:', error);
    }
  },

  getUnreadCount: (): number => {
    return notificationManager.getAll().filter(n => !n.read).length;
  },

  deleteOld: (): void => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const notifications = notificationManager.getAll();
    const updated = notifications.filter(n => new Date(n.createdAt) > thirtyDaysAgo);

    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (error) {
      console.error('Failed to delete old notifications:', error);
    }
  },
};
```

---

### 2. Créer `components/NotificationPanel.tsx`

```typescript
// components/NotificationPanel.tsx

import React, { useState, useEffect } from 'react';
import { X, Check, Trash2, Bell, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationManager, type AppNotification } from '../services/notificationManager';

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = () => {
    setNotifications(notificationManager.getAll());
    setUnreadCount(notificationManager.getUnreadCount());
  };

  useEffect(() => {
    if (isOpen) {
      loadNotifications();
    }
  }, [isOpen]);

  // Écouter les mises à jour
  useEffect(() => {
    const handleUpdate = () => loadNotifications();
    window.addEventListener('notifications-updated', handleUpdate);
    return () => window.removeEventListener('notifications-updated', handleUpdate);
  }, []);

  const handleMarkAsRead = (id: string) => {
    notificationManager.markAsRead(id);
    loadNotifications();
  };

  const handleMarkAllAsRead = () => {
    notificationManager.markAllAsRead();
    loadNotifications();
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    notificationManager.delete(id);
    loadNotifications();
  };

  const handleDeleteAll = () => {
    notificationManager.deleteAll();
    loadNotifications();
  };

  const handleClick = (notif: AppNotification) => {
    // Marquer comme lu et naviguer si y a un lien
    notificationManager.markAsRead(notif.id);
    if (notif.link) {
      navigate(notif.link);
    }
    onClose();
  };

  const getIconForType = (type: AppNotification['type']) => {
    switch (type) {
      case 'success':
        return <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
          <Check className="w-4 h-4 text-green-600" />
        </div>;
      case 'error':
        return <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
          <X className="w-4 h-4 text-red-600" />
        </div>;
      case 'warning':
        return <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
          <Bell className="w-4 h-4 text-amber-600" />
        </div>;
      default:
        return <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
          <Bell className="w-4 h-4 text-blue-600" />
        </div>;
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours} h`;
    return `Il y a ${days} j`;
  };

  const groupNotifications = (notifs: AppNotification[]) => {
    const now = new Date();
    const today = now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    return {
      today: notifs.filter(n => new Date(n.createdAt).toDateString() === today),
      yesterday: notifs.filter(n => new Date(n.createdAt).toDateString() === yesterday.toDateString()),
      older: notifs.filter(n => {
        const d = new Date(n.createdAt);
        return d.toDateString() !== today && d.toDateString() !== yesterday.toDateString();
      }),
    };
  };

  if (!isOpen) return null;

  const grouped = groupNotifications(notifications);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-20 top-16 z-50 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[600px] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-2xl">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-slate-600" />
            <h3 className="font-bold text-slate-900">Notifications</h3>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Tout lire
              </button>
            )}
            {notifications.length > 0 && (
              <button
                onClick={handleDeleteAll}
                className="text-xs font-semibold text-red-600 hover:text-red-700"
              >
                Tout effacer
              </button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-2">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Bell className="w-12 h-12 mb-3 opacity-50" />
              <p className="text-sm">Aucune notification</p>
            </div>
          ) : (
            <>
              {/* Aujourd'hui */}
              {grouped.today.length > 0 && (
                <>
                  <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase">
                    Aujourd'hui
                  </div>
                  {grouped.today.map(notif => (
                    <div
                      key={notif.id}
                      onClick={() => handleClick(notif)}
                      className={`p-3 rounded-xl mb-2 cursor-pointer transition hover:bg-slate-50 ${
                        !notif.read ? 'bg-blue-50 border-l-4 border-blue-500' : 'bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {getIconForType(notif.type)}
                        <div className="flex-1 min-w-0">
                          <p className={`font-semibold text-sm ${!notif.read ? 'text-slate-900' : 'text-slate-500'}`}>
                            {notif.title}
                          </p>
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {notif.message}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(new Date(notif.createdAt))}
                            </span>
                            <button
                              onClick={(e) => handleDelete(notif.id, e)}
                              className="text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* Hier */}
              {grouped.yesterday.length > 0 && (
                <>
                  <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase">
                    Hier
                  </div>
                  {grouped.yesterday.map(notif => (
                    <div
                      key={notif.id}
                      onClick={() => handleClick(notif)}
                      className={`p-3 rounded-xl mb-2 cursor-pointer transition hover:bg-slate-50 ${
                        !notif.read ? 'bg-blue-50 border-l-4 border-blue-500' : 'bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {getIconForType(notif.type)}
                        <div className="flex-1 min-w-0">
                          <p className={`font-semibold text-sm ${!notif.read ? 'text-slate-900' : 'text-slate-500'}`}>
                            {notif.title}
                          </p>
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {notif.message}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(new Date(notif.createdAt))}
                            </span>
                            <button
                              onClick={(e) => handleDelete(notif.id, e)}
                              className="text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* Plus anciens */}
              {grouped.older.length > 0 && (
                <>
                  <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase">
                    Plus anciens
                  </div>
                  {grouped.older.map(notif => (
                    <div
                      key={notif.id}
                      onClick={() => handleClick(notif)}
                      className={`p-3 rounded-xl mb-2 cursor-pointer transition hover:bg-slate-50 ${
                        !notif.read ? 'bg-blue-50 border-l-4 border-blue-500' : 'bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {getIconForType(notif.type)}
                        <div className="flex-1 min-w-0">
                          <p className={`font-semibold text-sm ${!notif.read ? 'text-slate-900' : 'text-slate-500'}`}>
                            {notif.title}
                          </p>
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {notif.message}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(new Date(notif.createdAt))}
                            </span>
                            <button
                              onClick={(e) => handleDelete(notif.id, e)}
                              className="text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};
```

---

### 3. Modifier `components/Layout.tsx`

#### A. Ajouter les imports (après les imports existants)

```typescript
import { notificationManager } from '../services/notificationManager';
import { NotificationPanel } from './NotificationPanel';
```

#### B. Ajouter l'état dans le composant Layout

```typescript
const Layout: React.FC<LayoutProps> = ({ children, user, onLogout }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [flashMsg, setFlashMsg] = useState('');
  const [flashType, setFlashType] = useState<'success' | 'error' | 'info'>('success');

  // ← AJOUTER CETTE LIGNE :
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();
  // ... reste du code
```

#### C. Ajouter l'effet pour écouter les mises à jour

```typescript
  // ← AJOUTER CET useEffect APRÈS L'USEEFFAIT EXISTANT :
  useEffect(() => {
    const updateUnreadCount = () => {
      setUnreadCount(notificationManager.getUnreadCount());
    };

    updateUnreadCount();

    window.addEventListener('notifications-updated', updateUnreadCount);
    return () => window.removeEventListener('notifications-updated', updateUnreadCount);
  }, []);
```

#### D. Modifier le bouton Bell (ligne ~247-250)

**Remplacer :**
```typescript
<button className="relative p-2 text-slate-500 hover:text-primary transition">
  <Bell className="w-6 h-6" />
  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
</button>
```

**Par :**
```typescript
<button
  onClick={() => setNotifPanelOpen(!notifPanelOpen)}
  className="relative p-2 text-slate-500 hover:text-primary transition"
>
  <Bell className="w-6 h-6" />
  {unreadCount > 0 && (
    <span className="absolute top-1 right-1 w-5 h-5 flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full">
      {unreadCount > 9 ? '9+' : unreadCount}
    </span>
  )}
</button>
```

#### E. Ajouter le composant NotificationPanel (avant la balise de fermeture </div> finale)

```typescript
        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-6">
          <div className="max-w-7xl mx-auto">
            {flashMsg && (
              <div
                className={`mb-6 rounded-xl px-4 py-3 font-semibold border ${
                  flashType === 'error'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : flashType === 'info'
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-green-50 border-green-200 text-green-700'
                }`}
              >
                {flashMsg}
              </div>
            )}
            {children}
          </div>
        </div>

        {/* ← AJOUTER LE PANNEAU DE NOTIFICATIONS ICI : */}
        <NotificationPanel
          isOpen={notifPanelOpen}
          onClose={() => setNotifPanelOpen(false)}
        />
      </main>
    </div>
  );
};
```

---

### 4. Connecter notificationService à notificationManager

Modifier `services/notificationService.ts` pour ajouter `notificationManager` dans chaque méthode qui envoie une notification.

**Exemple avec la méthode `adPublished` :**

**Avant :**
```typescript
adPublished: (adTitle: string) => {
  notificationService.send(
    "Annonce publiée !",
    `"${adTitle}" est maintenant en ligne et visible dans les newsletters.`
  );
},
```

**Après :**
```typescript
adPublished: (adTitle: string) => {
  // Notification browser
  notificationService.send(
    "Annonce publiée !",
    `"${adTitle}" est maintenant en ligne et visible dans les newsletters.`
  );

  // Stocker dans l'historique
  notificationManager.add({
    title: "Annonce publiée !",
    message: `"${adTitle}" est maintenant en ligne et visible dans les newsletters.`,
    type: 'success',
    link: '/ads',
  });
},
```

**À faire pour toutes les méthodes :**
- `adApproved`
- `adRejected`
- `adPending`
- `newsletterSent`
- `newsletterScheduled`
- `paymentSuccess`
- `creditsLow`
- `creditsPurchased`
- `newPendingAd`

---

## 🎯 Résumé pour le développeur

### Temps estimé : **2-3 heures**

1. **Créer `notificationManager.ts`** - 30 min
2. **Créer `NotificationPanel.tsx`** - 1h30
3. **Modifier `Layout.tsx`** - 30 min
4. **Connecter `notificationService`** - 30 min

### Points d'attention

- ⚠️ **localStorage limité** à 5-10MB, donc MAX_NOTIFICATIONS = 50
- ⚠️ **Persistance** : Les notifications sont perdues si l'utilisateur vide le cache
- ⚠️ **Permission** : Les notifications ne s'affichent que si l'utilisateur a accepté
- ⚠️ **Badge** : Ne pas afficher si unreadCount === 0
- ⚠️ **Performance** : Nettoyer les notifications de plus de 30 jours

### Tests à faire

```bash
# 1. Créer une annonce → Vérifier notification stockée
localStorage.getItem('app_notifications')

# 2. Cliquer sur la cloche → Vérifier panel ouvert
# 3. Vérifier badge dynamique
# 4. Tester "Tout lire"
# 5. Tester suppression
# 6. Tester navigation vers les liens
```

---

**Date de création :** 2026-02-03
**Version :** 1.0
**Statut :** Prêt à implémenter
