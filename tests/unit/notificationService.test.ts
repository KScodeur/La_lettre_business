import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notificationManager } from '../../services/notificationManager';
import { notificationService } from '../../services/notificationService';

class FakeNotification {
  static permission = 'granted';
  static instances: Array<{ title: string; options: NotificationOptions }> = [];
  static requestPermission = vi.fn(async () => 'granted');

  constructor(title: string, options: NotificationOptions) {
    FakeNotification.instances.push({ title, options });
  }
}

describe('notificationService', () => {
  beforeEach(() => {
    localStorage.clear();
    FakeNotification.instances = [];
    vi.unstubAllGlobals();
    vi.stubGlobal('Notification', FakeNotification as unknown as typeof Notification);
  });

  it('persists adPublished notifications', () => {
    notificationService.adPublished('Sauve');

    const stored = notificationManager.getAll();
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe('Annonce publiée !');
    expect(stored[0].link).toBe('/ads');
    expect(FakeNotification.instances).toHaveLength(1);
  });

  it('captures payment errors as error notifications', () => {
    notificationService.paymentFailed('carte refusée');
    const stored = notificationManager.getAll()[0];

    expect(stored.type).toBe('error');
    expect(stored.message).toContain('carte refusée');
    expect(stored.link).toBe('/billing');
    expect(FakeNotification.instances[0].title).toBe('Paiement échoué');
  });
});
