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
    notificationManager.markAsRead(notif.id);
    if (notif.link) {
      navigate(notif.link);
    }
    onClose();
  };

  const getIconForType = (type: AppNotification['type']) => {
    switch (type) {
      case 'success':
        return (
          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
            <Check className="w-4 h-4 text-green-600" />
          </div>
        );
      case 'error':
        return (
          <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
            <X className="w-4 h-4 text-red-600" />
          </div>
        );
      case 'warning':
        return (
          <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
            <Bell className="w-4 h-4 text-amber-600" />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
            <Bell className="w-4 h-4 text-blue-600" />
          </div>
        );
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "À l'instant";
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
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="fixed right-20 top-16 z-50 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[600px] flex flex-col">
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

        <div className="flex-1 overflow-y-auto p-2">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Bell className="w-12 h-12 mb-3 opacity-50" />
              <p className="text-sm">Aucune notification</p>
            </div>
          ) : (
            <>
              {grouped.today.length > 0 && (
                <>
                  <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase">Aujourd'hui</div>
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
                          <p className="text-xs text-slate-600 line-clamp-2">{notif.message}</p>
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

              {grouped.yesterday.length > 0 && (
                <>
                  <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase">Hier</div>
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
                          <p className="text-xs text-slate-600 line-clamp-2">{notif.message}</p>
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

              {grouped.older.length > 0 && (
                <>
                  <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase">Plus anciens</div>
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
                          <p className="text-xs text-slate-600 line-clamp-2">{notif.message}</p>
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
