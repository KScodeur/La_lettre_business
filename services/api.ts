import { apiService } from './apiService';

// Wrapper API avec interface plus simple
export const api = {
  get: async (url: string) => {
    const response = await fetch(`${apiService.API_BASE}${url}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
      const err: any = new Error(error.message || error.error || 'Erreur lors de la requête');
      err.response = { data: error };
      throw err;
    }

    return response.json();
  },

  post: async (url: string, data: any) => {
    const response = await fetch(`${apiService.API_BASE}${url}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
      const err: any = new Error(error.message || error.error || 'Erreur lors de la requête');
      err.response = { data: error };
      throw err;
    }

    return response.json();
  },

  patch: async (url: string, data: any) => {
    const response = await fetch(`${apiService.API_BASE}${url}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
      const err: any = new Error(error.message || error.error || 'Erreur lors de la requête');
      err.response = { data: error };
      throw err;
    }

    return response.json();
  },

  delete: async (url: string) => {
    const response = await fetch(`${apiService.API_BASE}${url}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
      const err: any = new Error(error.message || error.error || 'Erreur lors de la requête');
      err.response = { data: error };
      throw err;
    }

    return response.json();
  },
};
