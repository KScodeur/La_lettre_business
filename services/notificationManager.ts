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
    const updated = notifications.map(n => (n.id === id ? { ...n, read: true } : n));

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
