import React, { useState, useEffect, useCallback } from 'react';
import { Briefcase, Trash2, Edit } from 'lucide-react';
import { apiService } from '../../../services/apiService';
import { toastSuccess } from '../../../utils/toast';
import { useConfirm as useConfirmDialog } from '../../../components/ConfirmDialog';
import { Pack, PromoCode, PromoType } from '../../../types';

export const AdminOffers = () => {
  const { confirm: confirmDialog } = useConfirmDialog();

  // Data State
  const [packs, setPacks] = useState<Pack[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Pack form state
  const [packForm, setPackForm] = useState<Partial<Pack>>({
    name: '',
    price: 0,
    credits: 1,
    description: '',
    features: [],
    isPopular: false
  });
  const [editingPack, setEditingPack] = useState<Pack | null>(null);

  // Promo form state
  const [promoForm, setPromoForm] = useState<Partial<PromoCode>>({
    code: '',
    type: PromoType.PERCENT,
    value: 10,
    maxUses: undefined,
    expirationDate: undefined,
    active: true,
    currentUses: 0
  });

  // Load data
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, pr] = await Promise.all([
        apiService.packs.list(),
        apiService.promos.list()
      ]);
      setPacks(p.map(pack => ({
        ...pack,
        features: pack.features.map(feature => feature.label)
      })));
      setPromos(pr);
    } catch (error) {
      console.error('Error loading offers:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handlers for Packs
  const resetPackForm = () => {
    setEditingPack(null);
    setPackForm({ name: '', price: 0, credits: 1, description: '', features: [], isPopular: false });
  };

  const handleSavePack = async () => {
    setActionLoading(true);
    try {
      const newPack: Pack = {
        id: editingPack ? editingPack.id : `pack_${Math.random().toString(36).substr(2, 9)}`,
        name: packForm.name || 'New Pack',
        price: Number(packForm.price),
        credits: Number(packForm.credits),
        description: packForm.description || '',
        features: packForm.features || [],
        isPopular: packForm.isPopular || false
      };
      await apiService.packs.save(newPack);
      await loadData();
      resetPackForm();
      toastSuccess(editingPack ? 'Pack mis à jour' : 'Pack créé');
    } catch (error) {
      console.error('Error saving pack:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePack = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Supprimer le pack',
      message: 'Êtes-vous sûr de vouloir supprimer ce pack ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });
    if (!confirmed) return;
    try {
      await apiService.packs.remove(id);
      await loadData();
      toastSuccess('Pack supprimé avec succès');
    } catch (error) {
      console.error('Error deleting pack:', error);
    }
  };

  // Handlers for Promos
  const resetPromoForm = () => {
    setPromoForm({
      code: '',
      type: PromoType.PERCENT,
      value: 10,
      maxUses: undefined,
      expirationDate: undefined,
      active: true,
      currentUses: 0
    });
  };

  const handleSavePromo = async () => {
    setActionLoading(true);
    try {
      const newPromo: PromoCode = {
        id: `promo_${Math.random().toString(36).substr(2, 9)}`,
        code: promoForm.code?.toUpperCase() || 'CODE',
        type: promoForm.type || PromoType.PERCENT,
        value: Number(promoForm.value),
        maxUses: promoForm.maxUses ? Number(promoForm.maxUses) : undefined,
        currentUses: 0,
        expirationDate: promoForm.expirationDate,
        active: promoForm.active ?? true
      };
      const saved = await apiService.promos.save(newPromo);
      setPromos(prev => [...prev, saved]);
      resetPromoForm();
      toastSuccess('Code promo créé avec succès');
    } catch (error) {
      console.error('Error saving promo:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletePromo = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Supprimer le code promo',
      message: 'Êtes-vous sûr de vouloir supprimer ce code promo ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });
    if (!confirmed) return;
    try {
      await apiService.promos.remove(id);
      setPromos(prev => prev.filter(p => p.id !== id));
      toastSuccess('Code promo supprimé avec succès');
    } catch (error) {
      console.error('Error deleting promo:', error);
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
            <Briefcase className="w-6 h-6 text-purple-500" />
            Offres & Affiliation
          </h2>
          <p className="text-slate-500">Gestion des packs de crédits et codes promotionnels</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* PACKS */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Packs</h2>
              <p className="text-sm text-slate-500">Gestion des offres de crédits.</p>
            </div>
            {editingPack && <span className="text-xs font-bold text-amber-600">Édition en cours</span>}
          </div>
          <div className="p-6 border-b border-slate-100 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <input
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                placeholder="Nom du pack"
                value={packForm.name || ''}
                onChange={(e) => setPackForm(prev => ({ ...prev, name: e.target.value }))}
              />
              <input
                type="number"
                min="0"
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                placeholder="Prix (EUR)"
                value={packForm.price ?? 0}
                onChange={(e) => setPackForm(prev => ({ ...prev, price: Number(e.target.value) }))}
              />
              <input
                type="number"
                min="1"
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                placeholder="Crédits"
                value={packForm.credits ?? 1}
                onChange={(e) => setPackForm(prev => ({ ...prev, credits: Number(e.target.value) }))}
              />
              <input
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                placeholder="Description courte"
                value={packForm.description || ''}
                onChange={(e) => setPackForm(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <input
              className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              placeholder="Features (séparées par des virgules)"
              value={(packForm.features || []).join(', ')}
              onChange={(e) => {
                const features = e.target.value.split(',').map(feature => feature.trim()).filter(Boolean);
                setPackForm(prev => ({ ...prev, features }));
              }}
            />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={Boolean(packForm.isPopular)}
                onChange={(e) => setPackForm(prev => ({ ...prev, isPopular: e.target.checked }))}
              />
              Marquer comme populaire
            </label>
            <div className="flex gap-3">
              <button
                onClick={handleSavePack}
                disabled={actionLoading}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 disabled:opacity-70"
              >
                {editingPack ? 'Mettre à jour' : 'Ajouter le pack'}
              </button>
              {editingPack && (
                <button
                  onClick={resetPackForm}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
              )}
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {packs.length > 0 ? packs.map(pack => (
              <div key={pack.id} className="p-4 flex items-start justify-between hover:bg-slate-50/50">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-900 text-sm">{pack.name}</p>
                    {pack.isPopular && (
                      <span className="text-[10px] uppercase font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded">Populaire</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{pack.description}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {pack.credits} crédits • {pack.price} EUR
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {pack.features.map((feature, i) => (
                      <span key={`${pack.id}-${i}`} className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingPack(pack);
                      setPackForm({ ...pack });
                    }}
                    className="p-2 text-slate-500 hover:text-indigo-600"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeletePack(pack.id)}
                    className="p-2 text-slate-500 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )) : (
              <div className="p-6 text-sm text-slate-500">Aucun pack disponible.</div>
            )}
          </div>
        </div>

        {/* PROMOS */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-xl font-bold text-slate-900">Codes promo</h2>
            <p className="text-sm text-slate-500">Créer et gérer les promotions.</p>
          </div>
          <div className="p-6 border-b border-slate-100 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <input
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                placeholder="Code"
                value={promoForm.code || ''}
                onChange={(e) => setPromoForm(prev => ({ ...prev, code: e.target.value }))}
              />
              <select
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                value={promoForm.type || PromoType.PERCENT}
                onChange={(e) => setPromoForm(prev => ({ ...prev, type: e.target.value as PromoType }))}
              >
                <option value={PromoType.PERCENT}>Pourcentage</option>
                <option value={PromoType.FIXED}>Montant fixe</option>
                <option value={PromoType.CREDIT_BONUS}>Bonus crédits</option>
              </select>
              <input
                type="number"
                min="0"
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                placeholder="Valeur"
                value={promoForm.value ?? 0}
                onChange={(e) => setPromoForm(prev => ({ ...prev, value: Number(e.target.value) }))}
              />
              <input
                type="number"
                min="0"
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                placeholder="Max utilisations"
                value={promoForm.maxUses ?? ''}
                onChange={(e) => setPromoForm(prev => ({ ...prev, maxUses: e.target.value ? Number(e.target.value) : undefined }))}
              />
              <input
                type="date"
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                value={promoForm.expirationDate || ''}
                onChange={(e) => setPromoForm(prev => ({ ...prev, expirationDate: e.target.value }))}
              />
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={Boolean(promoForm.active)}
                  onChange={(e) => setPromoForm(prev => ({ ...prev, active: e.target.checked }))}
                />
                Actif
              </label>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleSavePromo}
                disabled={actionLoading}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 disabled:opacity-70"
              >
                Ajouter le code
              </button>
              <button
                onClick={resetPromoForm}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Réinitialiser
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {promos.length > 0 ? promos.map(promo => (
              <div key={promo.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50">
                <div>
                  <p className="font-bold text-slate-900 text-sm">{promo.code}</p>
                  <p className="text-xs text-slate-500">
                    {promo.type} • {promo.value}{promo.type === PromoType.PERCENT ? '%' : '€'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {promo.currentUses}/{promo.maxUses ?? 'illimité'} utilisations
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold ${promo.active ? 'text-green-600' : 'text-slate-400'}`}>
                    {promo.active ? 'Actif' : 'Inactif'}
                  </span>
                  <button onClick={() => handleDeletePromo(promo.id)} className="p-2 text-slate-500 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )) : (
              <div className="p-6 text-sm text-slate-500">Aucun code promo disponible.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
