import { notificationManager } from './notificationManager';

type NotificationType = 'success' | 'error' | 'warning' | 'info';

const persistNotification = (
  title: string,
  message: string,
  type: NotificationType,
  link?: string
) => {
  notificationManager.add({ title, message, type, link });
};

export const notificationService = {
  requestPermission: async () => {
    if (!("Notification" in window)) return false;
    const permission = await Notification.requestPermission();
    return permission === "granted";
  },

  checkPermission: () => {
    if (!("Notification" in window)) return false;
    return Notification.permission === "granted";
  },

  send: (title: string, body: string, icon?: string) => {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: icon || "https://cdn-icons-png.flaticon.com/512/190/190411.png",
        silent: false,
        requireInteraction: false,
      });
    }
  },

  // Notifications pour les annonces
  adPublished: (adTitle: string) => {
    const title = "Annonce publiée !";
    const message = `"${adTitle}" est maintenant en ligne et visible dans les newsletters.`;

    notificationService.send(title, message);
    persistNotification(title, message, 'success', '/ads');
  },

  adApproved: (adTitle: string) => {
    const title = "Annonce approuvée";
    const message = `"${adTitle}" a été validée et est maintenant active.`;

    notificationService.send(title, message);
    persistNotification(title, message, 'success', '/ads');
  },

  adRejected: (adTitle: string, reason?: string) => {
    const title = "Annonce refusée";
    const message = `"${adTitle}" n'a pas été validée.${reason ? ` Raison: ${reason}` : ""}`;

    notificationService.send(title, message);
    persistNotification(title, message, 'error', '/ads');
  },

  adPending: (adTitle: string) => {
    const title = "Annonce en attente";
    const message = `"${adTitle}" est en attente de validation par l'administrateur.`;

    notificationService.send(title, message);
    persistNotification(title, message, 'warning', '/ads');
  },

  // Notifications pour les newsletters
  newsletterSent: (department: string, adsCount: number) => {
    const title = "Newsletter envoyée !";
    const message = `${adsCount} annonces diffusées dans le département ${department}.`;

    notificationService.send(title, message);
    persistNotification(title, message, 'success', '/admin/newsletters');
  },

  newsletterScheduled: (department: string, date: Date) => {
    const formattedDate = new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
    const title = "Newsletter programmée";
    const message = `Envoi prévu pour le ${department} le ${formattedDate}.`;

    notificationService.send(title, message);
    persistNotification(title, message, 'info', '/admin/newsletters');
  },

  // Notifications pour les paiements
  paymentSuccess: (amount: number, packName?: string) => {
    const title = "Paiement validé !";
    const message = `${amount}€ crédités${packName ? ` (${packName})` : ""}. Vos crédits sont disponibles.`;

    notificationService.send(title, message);
    persistNotification(title, message, 'success', '/billing');
  },

  paymentFailed: (reason: string) => {
    const title = "Paiement échoué";
    const message = `Une erreur est survenue: ${reason}`;

    notificationService.send(title, message);
    persistNotification(title, message, 'error', '/billing');
  },

  // Notifications pour les crédits
  creditsLow: (remaining: number) => {
    const title = "Crédits faibles";
    const message = `Il ne vous reste que ${remaining} crédit(s). Pensez à recharger !`;

    notificationService.send(title, message);
    persistNotification(title, message, 'warning', '/pricing');
  },

  creditsPurchased: (amount: number, newBalance: number) => {
    const title = "Crédits ajoutés !";
    const message = `+${amount} crédits ajoutés. Nouveau solde: ${newBalance}`;

    notificationService.send(title, message);
    persistNotification(title, message, 'success', '/billing');
  },

  // Notifications pour les modérations
  newPendingAd: () => {
    const title = "Nouvelle annonce à modérer";
    const message = "Une annonce attend votre validation dans l'admin.";

    notificationService.send(title, message);
    persistNotification(title, message, 'info', '/admin/moderation');
  },

  // Notifications générales
  genericSuccess: (message: string) => {
    const title = "Succès";

    notificationService.send(title, message);
    persistNotification(title, message, 'success');
  },

  genericError: (message: string) => {
    const title = "Erreur";

    notificationService.send(title, message);
    persistNotification(title, message, 'error');
  },
};
