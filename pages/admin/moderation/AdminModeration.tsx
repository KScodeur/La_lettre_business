import React, { useState, useEffect, useCallback } from 'react';
import { Gavel, Check, X } from 'lucide-react';
import { apiService } from '../../../services/apiService';
import { notificationService } from '../../../services/notificationService';
import { Ad, AdStatus } from '../../../types';
import { toastError, toastSuccess } from '../../../utils/toast';

export const AdminModeration = () => {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [adForm, setAdForm] = useState({
    title: '',
    body: '',
    department: '',
    sector: '',
    price: '',
    targetUrl: '',
    ctaText: '',
  });
  const [requestMessage, setRequestMessage] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [messageSending, setMessageSending] = useState(false);

  const loadAds = useCallback(async () => {
    setLoading(true);
    try {
      const adList = await apiService.admin.listAds();
      setAds(adList.map((ad: any) => ({
        id: ad.id,
        title: ad.title,
        body: ad.body,
        department: ad.department,
        sector: ad.sector,
        price: ad.price,
        status: ad.status,
        clicks: ad.clicks,
        ctr: ad.ctr,
        date: ad.createdAt,
        image: ad.imageUrl,
        ctaText: ad.ctaText,
        country: ad.country,
        dailyClicks: ad.dailyClicks ?? [],
        isPremium: ad.isPremium,
        userEmail: ad.user?.email,
        targetUrl: ad.targetUrl
      })));
    } catch (error) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const pendingAds = ads.filter(ad => ad.status === AdStatus.PENDING);

  const handleModeration = async (status: AdStatus, ad: Ad) => {
    setActionLoading(true);
    try {
      const updated = await apiService.admin.updateAdStatus(ad.id, status);
      setAds(ads.map(a => a.id === ad.id ? { ...a, status: (updated as any).status } : a));

      // Envoyer la notification appropriée
      if (status === AdStatus.PUBLISHED) {
        notificationService.adApproved(ad.title);
      } else if (status === AdStatus.REJECTED) {
        notificationService.adRejected(ad.title);
      }
    } catch (error) {
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (ad: Ad) => {
    setSelectedAd(ad);
    setAdForm({
      title: ad.title,
      body: ad.body || '',
      department: ad.department || '',
      sector: ad.sector || '',
      price: ad.price !== undefined && ad.price !== null ? String(ad.price) : '',
      targetUrl: ad.targetUrl || '',
      ctaText: ad.ctaText || '',
    });
    setRequestMessage('');
    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    setEditModalOpen(false);
    setSelectedAd(null);
    setRequestMessage('');
  };

  const handleSaveAdChanges = async () => {
    if (!selectedAd) return;
    const payload: any = {};
    if (adForm.title.trim() && adForm.title.trim() !== selectedAd.title) payload.title = adForm.title.trim();
    if (adForm.body.trim() && adForm.body.trim() !== (selectedAd.body || '')) payload.body = adForm.body.trim();
    if (adForm.department.trim() && adForm.department.trim() !== selectedAd.department) payload.department = adForm.department.trim();
    if (adForm.sector.trim() && adForm.sector.trim() !== selectedAd.sector) payload.sector = adForm.sector.trim();
    if (adForm.price.trim()) {
      const priceNumber = Number(adForm.price);
      if (!Number.isNaN(priceNumber) && priceNumber !== selectedAd.price) {
        payload.price = priceNumber;
      }
    }
    if (adForm.targetUrl.trim() && adForm.targetUrl.trim() !== (selectedAd.targetUrl || '')) {
      payload.targetUrl = adForm.targetUrl.trim();
    }
    if (adForm.ctaText.trim() && adForm.ctaText.trim() !== (selectedAd.ctaText || '')) {
      payload.ctaText = adForm.ctaText.trim();
    }
    if (!Object.keys(payload).length) {
      toastError('Aucune modification détectée.');
      return;
    }
    setModalLoading(true);
    try {
      const updated = await apiService.admin.updateAd(selectedAd.id, payload);
      const refreshed = {
        ...selectedAd,
        ...updated,
      };
      setAds((prev) => prev.map((item) => (item.id === updated.id ? refreshed : item)));
      toastSuccess('Annonce mise à jour');
      closeEditModal();
    } catch (error) {
      toastError('Impossible d\'enregistrer les modifications.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleRequestEdit = async () => {
    if (!selectedAd) return;
    if (!requestMessage.trim()) {
      toastError('Ajoutez un message pour le client.');
      return;
    }
    setMessageSending(true);
    try {
      await apiService.admin.requestAdEdit(selectedAd.id, requestMessage.trim());
      toastSuccess('Notification envoyée au client.');
      setRequestMessage('');
    } catch (error) {
      toastError('Impossible d\'envoyer la notification.');
    } finally {
      setMessageSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Gavel className="w-6 h-6 text-red-500" />
            Modération
          </h2>
          <p className="text-slate-500">Validez ou refusez les campagnes en attente</p>
        </div>
      </div>

      {/* Pending Ads List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-xl font-bold text-slate-900">Annonces en attente</h3>
          <p className="text-sm text-slate-500">{pendingAds.length} annonce(s) à modérer</p>
        </div>
      <div className="divide-y divide-slate-100">
        {pendingAds.length > 0 ? pendingAds.map(ad => (
          <div
            key={ad.id}
            onClick={() => openEditModal(ad)}
            className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-slate-50/50 cursor-pointer"
          >
            <div className="flex-1">
              <p className="font-bold text-slate-900 text-sm">{ad.title}</p>
              <p className="text-xs text-slate-500">
                {ad.userEmail || 'client inconnu'} • {ad.department} • {ad.sector}
              </p>
                {ad.body && (
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{ad.body}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleModeration(AdStatus.PUBLISHED, ad);
                  }}
                  disabled={actionLoading}
                  className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 disabled:opacity-70 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Publier
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleModeration(AdStatus.REJECTED, ad);
                  }}
                  disabled={actionLoading}
                  className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 disabled:opacity-70 flex items-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Refuser
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(ad);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Modifier
                </button>
              </div>
            </div>
          )) : (
            <div className="p-8 text-center">
              <Gavel className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">Aucune annonce en attente de modération.</p>
            </div>
          )}
        </div>
      </div>
      {editModalOpen && selectedAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl border border-slate-200 p-6 space-y-5 overflow-y-auto max-h-[90vh]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Modifier l'annonce</h3>
                <p className="text-sm text-slate-500">{selectedAd.title}</p>
              </div>
              <button
                onClick={closeEditModal}
                className="text-sm font-semibold text-slate-500 hover:text-slate-800"
              >
                Fermer
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Titre</label>
                <input
                  value={adForm.title}
                  onChange={(e) => setAdForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Secteur</label>
                <input
                  value={adForm.sector}
                  onChange={(e) => setAdForm(prev => ({ ...prev, sector: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Département</label>
                <input
                  value={adForm.department}
                  onChange={(e) => setAdForm(prev => ({ ...prev, department: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prix</label>
                <input
                  type="number"
                  min="0"
                  value={adForm.price}
                  onChange={(e) => setAdForm(prev => ({ ...prev, price: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Corps de l'annonce</label>
                <textarea
                  value={adForm.body}
                  onChange={(e) => setAdForm(prev => ({ ...prev, body: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm min-h-[120px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">CTA / Bouton</label>
                <input
                  value={adForm.ctaText}
                  onChange={(e) => setAdForm(prev => ({ ...prev, ctaText: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lien cible</label>
                <input
                  value={adForm.targetUrl}
                  onChange={(e) => setAdForm(prev => ({ ...prev, targetUrl: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Message au client</label>
              <textarea
                placeholder="Expliquez ce que le client doit ajuster"
                value={requestMessage}
                onChange={(e) => setRequestMessage(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm min-h-[100px]"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleRequestEdit}
                  disabled={messageSending}
                  className="px-4 py-2 rounded-lg bg-amber-100 text-amber-700 text-sm font-semibold hover:bg-amber-200 disabled:opacity-60"
                >
                  Envoyer la demande de modifications
                </button>
                <span className="text-xs text-slate-400 italic">L'email contient le titre, votre message et la référence client.</span>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={closeEditModal}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:border-slate-400 hover:text-slate-800"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveAdChanges}
                disabled={modalLoading}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
