import toast from 'react-hot-toast';

/**
 * Système de toast personnalisé pour le projet
 * Remplace les alert() natives par des toast notifications élégantes
 */

type ToastType = 'success' | 'error' | 'loading' | 'info' | 'warning';

const toastStyles = {
  success: {
    icon: '✅',
    className: 'border-l-4 border-green-500',
  },
  error: {
    icon: '❌',
    className: 'border-l-4 border-red-500',
  },
  warning: {
    icon: '⚠️',
    className: 'border-l-4 border-yellow-500',
  },
  info: {
    icon: 'ℹ️',
    className: 'border-l-4 border-blue-500',
  },
  loading: {
    icon: '⏳',
    className: 'border-l-4 border-gray-500',
  },
};

/**
 * Affiche un toast de succès
 */
export const toastSuccess = (message: string) => {
  return toast(message, {
    icon: toastStyles.success.icon,
    className: `${toastStyles.success.className} bg-white dark:bg-gray-800 shadow-lg`,
    duration: 4000,
  });
};

/**
 * Affiche un toast d'erreur
 */
export const toastError = (message: string) => {
  return toast(message, {
    icon: toastStyles.error.icon,
    className: `${toastStyles.error.className} bg-white dark:bg-gray-800 shadow-lg`,
    duration: 5000,
  });
};

/**
 * Affiche un toast d'avertissement
 */
export const toastWarning = (message: string) => {
  return toast(message, {
    icon: toastStyles.warning.icon,
    className: `${toastStyles.warning.className} bg-white dark:bg-gray-800 shadow-lg`,
    duration: 4000,
  });
};

/**
 * Affiche un toast d'information
 */
export const toastInfo = (message: string) => {
  return toast(message, {
    icon: toastStyles.info.icon,
    className: `${toastStyles.info.className} bg-white dark:bg-gray-800 shadow-lg`,
    duration: 4000,
  });
};

/**
 * Affiche un toast de chargement
 * @returns Fonction pour dismiss le toast
 */
export const toastLoading = (message: string = 'Chargement...') => {
  return toast.loading(message, {
    className: `${toastStyles.loading.className} bg-white dark:bg-gray-800 shadow-lg`,
  });
};

/**
 * Affiche une promesse de chargement avec toast
 */
export const toastPromise = <T,>(
  promise: Promise<T>,
  {
    loading = 'Chargement...',
    success = 'Opération réussie',
    error = 'Une erreur est survenue',
  }: {
    loading?: string;
    success?: string | ((data: T) => string);
    error?: string | ((err: Error) => string);
  } = {}
) => {
  return toast.promise(promise, {
    loading,
    success,
    error,
  });
};

/**
 * Alias pour rétrocompatibilité avec alert()
 * @deprecated Utiliser toastError à la place
 */
export const alert = (message: string) => {
  console.warn('alert() est déprécié, utilisez toastError() ou toastWarning()');
  return toastError(message);
};

/**
 * Dismiss tous les toasts
 */
export const dismissToasts = () => {
  toast.dismiss();
};

/**
 * Hook personnalisé pour utiliser les toasts
 */
export const useToast = () => {
  return {
    success: toastSuccess,
    error: toastError,
    warning: toastWarning,
    info: toastInfo,
    loading: toastLoading,
    promise: toastPromise,
    dismiss: dismissToasts,
  };
};

export const toast = {
  success: toastSuccess,
  error: toastError,
  warning: toastWarning,
  info: toastInfo,
  loading: toastLoading,
  promise: toastPromise,
  dismiss: dismissToasts,
};
