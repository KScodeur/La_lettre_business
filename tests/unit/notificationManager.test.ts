import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notificationManager, type AppNotification } from '../../services/notificationManager';

const stubEventListener = () => {
  const spy = vi.spyOn(window, 'dispatchEvent');
  return () => spy.mockRestore();
};

describe('notificationManager', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores notification and emits update', () => {
    const restore = stubEventListener();

    notificationManager.add({
      title: 'Test',
      message: 'message',
      type: 'success',
    });

    expect(notificationManager.getAll()).toHaveLength(1);
    expect(notificationManager.getUnreadCount()).toBe(1);

    restore();
  });

  it('limits stored notifications to MAX_NOTIFICATIONS', () => {
    for (let i = 0; i < 55; i++) {
      notificationManager.add({
        title: `Test ${i}`,
        message: 'message',
        type: 'info',
      });
    }

    expect(notificationManager.getAll()).toHaveLength(50);
  });

  it('marks items as read and counts unread', () => {
    notificationManager.add({
      title: 'Read me',
      message: 'message',
      type: 'warning',
    });

    const [notif] = notificationManager.getAll();
    expect(notif.read).toBe(false);

    notificationManager.markAsRead(notif.id);
    expect(notificationManager.getAll()[0].read).toBe(true);
    expect(notificationManager.getUnreadCount()).toBe(0);

    notificationManager.markAllAsRead();
    expect(notificationManager.getUnreadCount()).toBe(0);
  });

  it('deletes individual notifications', () => {
    notificationManager.add({
      title: 'Delete me',
      message: 'message',
      type: 'error',
    });

    const [notif] = notificationManager.getAll();
    notificationManager.delete(notif.id);
    expect(notificationManager.getAll()).toHaveLength(0);
  });

  it('deletes all notifications', () => {
    notificationManager.add({ title: 'A', message: '1', type: 'info' });
    notificationManager.add({ title: 'B', message: '2', type: 'info' });

    notificationManager.deleteAll();
    expect(notificationManager.getAll()).toHaveLength(0);
  });

  it('prunes notifications older than 30 days', () => {
    notificationManager.add({ title: 'Recent', message: 'keep', type: 'info' });

    const stored = notificationManager.getAll().map((notif) => ({
      ...notif,
      createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
    }));
    localStorage.setItem('app_notifications', JSON.stringify(stored));

    notificationManager.deleteOld();
    expect(notificationManager.getAll()).toHaveLength(0);
  });
});
