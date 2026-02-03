import React, { useState } from 'react';
import { Globe, Plus } from 'lucide-react';
import { EmailProviderList } from '../../../components/EmailProviderList';
import { EmailProviderForm } from '../../../components/EmailProviderForm';

export const AdminEmailProviders = () => {
  const [showProviderModal, setShowProviderModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState<any>(null);

  const handleCreateProvider = () => {
    setEditingProvider(null);
    setShowProviderModal(true);
  };

  const handleEditProvider = (provider: any) => {
    setEditingProvider(provider);
    setShowProviderModal(true);
  };

  const handleProviderSuccess = () => {
    setShowProviderModal(false);
    setEditingProvider(null);
  };

  const handleProviderCancel = () => {
    setShowProviderModal(false);
    setEditingProvider(null);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-6 h-6 text-blue-500" />
            Providers d'envoi d'emails
          </h2>
          <p className="text-slate-500">
            Gérez vos providers d'envoi (SendGrid, SMTP, Webhook, Export HTML)
          </p>
        </div>
        <button
          onClick={handleCreateProvider}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Ajouter un provider
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="p-6">
          <EmailProviderList onEdit={handleEditProvider} />
        </div>
      </div>

      {/* Modal de création/édition */}
      {showProviderModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900">
                {editingProvider ? 'Modifier le provider' : 'Ajouter un provider'}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Configurez un nouveau provider d'envoi d'emails
              </p>
            </div>
            <div className="p-6">
              <EmailProviderForm
                provider={editingProvider}
                onSuccess={handleProviderSuccess}
                onCancel={handleProviderCancel}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
