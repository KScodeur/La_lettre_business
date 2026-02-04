import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService, API_BASE } from '../../../services/apiService';
import { notificationService } from '../../../services/notificationService';
import { useLanguage } from '../../../contexts/LanguageContext';
import { toastError, toastSuccess } from '../../../utils/toast';
import { useConfirm as useConfirmDialog } from '../../../components/ConfirmDialog';
import CsvImportModal from '../../../components/CsvImportModal';
import TemplateEditor from '../../../components/TemplateEditor';
import {
  Mail,
  Globe,
  Clock,
  Briefcase,
  Zap,
  Shuffle,
  Upload,
  Plus,
  Eye,
  Edit,
  Check,
  X,
  Trash2,
  Loader2,
} from 'lucide-react';
import type {
  NewsletterConfig,
  AffiliateOffer,
  NewsletterTemplate,
} from '../../../types';

const templateFormInitialState = {
  name: '',
  slug: '',
  description: '',
  html: '',
  text: '',
  variables: '{}',
};

export const AdminNewsletters = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const confirm = useConfirmDialog();

  // State
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Newsletter configs
  const [newsletterConfigs, setNewsletterConfigs] = useState<NewsletterConfig[]>([]);

  // Affiliates
  const [affiliates, setAffiliates] = useState<AffiliateOffer[]>([]);

  // Preview
  const [generatedPreview, setGeneratedPreview] = useState<any[]>([]);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewDepartment, setPreviewDepartment] = useState('33');
  const [previewCountry, setPreviewCountry] = useState('FR');

  // Templates
  const [newsletterTemplates, setNewsletterTemplates] = useState<NewsletterTemplate[]>([]);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<NewsletterTemplate | null>(null);
  const [templateForm, setTemplateForm] = useState(templateFormInitialState);
  const [templateActionLoading, setTemplateActionLoading] = useState(false);

  // CSV Import
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvImportResult, setCsvImportResult] = useState<any>(null);

  // View affiliate
  const [viewAffiliate, setViewAffiliate] = useState<AffiliateOffer | null>(null);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [configs, affiliatesData, templates] = await Promise.all([
          apiService.newsletters.configs(),
          apiService.affiliates.list(),
          apiService.newsletters.templates.list(),
        ]);
        setNewsletterConfigs(configs);
        setAffiliates(affiliatesData);
        setNewsletterTemplates(templates);
      } catch (error) {
        toastError('Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Handlers
  const refreshTemplates = useCallback(async () => {
    try {
      const templates = await apiService.newsletters.templates.list();
      setNewsletterTemplates(templates);
    } catch (error) {
    }
  }, []);

  const openTemplateModal = (template?: NewsletterTemplate) => {
    if (template) {
      setEditingTemplate(template);
      setTemplateForm({
        name: template.name,
        slug: template.slug,
        description: template.description ?? '',
        html: template.html,
        text: template.text ?? '',
        variables: template.variables ? JSON.stringify(template.variables, null, 2) : '{}',
      });
    } else {
      setEditingTemplate(null);
      setTemplateForm({ ...templateFormInitialState });
    }
    setTemplateModalOpen(true);
  };

  const closeTemplateModal = useCallback(() => {
    setTemplateModalOpen(false);
    setEditingTemplate(null);
    setTemplateForm({ ...templateFormInitialState });
  }, []);

  const handleSubmitTemplate = useCallback(async () => {
    setTemplateActionLoading(true);
    let parsedVariables: Record<string, unknown> | undefined;
    if (templateForm.variables.trim()) {
      try {
        parsedVariables = JSON.parse(templateForm.variables);
      } catch {
        toastError('Variables JSON invalide');
        setTemplateActionLoading(false);
        return;
      }
    }

    const payload = {
      name: templateForm.name.trim(),
      slug: templateForm.slug.trim(),
      description: templateForm.description.trim() || undefined,
      html: templateForm.html,
      text: templateForm.text.trim() || undefined,
      variables: parsedVariables,
    };

    try {
      if (editingTemplate) {
        await apiService.newsletters.templates.update(editingTemplate.id, payload);
        toastSuccess('Template mis à jour');
      } else {
        await apiService.newsletters.templates.create(payload);
        toastSuccess('Template créé');
      }
      notificationService.genericSuccess(editingTemplate ? 'Template mis à jour avec succès' : 'Nouveau template créé');
      await refreshTemplates();
      closeTemplateModal();
    } catch (error) {
      toastError('Impossible d\'enregistrer le template');
    } finally {
      setTemplateActionLoading(false);
    }
  }, [editingTemplate, templateForm, refreshTemplates, closeTemplateModal]);

  const handleActivateTemplate = useCallback(async (template: NewsletterTemplate) => {
    if (template.isActive) return;
    setTemplateActionLoading(true);
    try {
      await apiService.newsletters.templates.activate(template.id);
      toastSuccess(`${template.name} est maintenant actif`);
      await refreshTemplates();
    } catch (error) {
      toastError('Impossible d\'activer ce template');
    } finally {
      setTemplateActionLoading(false);
    }
  }, [refreshTemplates]);

  const handleEditAffiliate = (aff: AffiliateOffer) => {
    navigate('/admin/create-affiliate', { state: { editAffiliate: aff, returnTab: 'newsletters' } });
  };

  const handleCreateAffiliate = () => {
    navigate('/admin/create-affiliate', { state: { returnTab: 'newsletters' } });
  };

  const handleDeleteAffiliate = async (id: string) => {
    const confirmed = await confirm({
      title: 'Supprimer l\'offre partenaire',
      message: 'Êtes-vous sûr de vouloir supprimer cette offre partenaire ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });
    if (!confirmed) return;
    try {
      await apiService.affiliates.remove(id);
      setAffiliates(prev => prev.filter(a => a.id !== id));
      toastSuccess('Offre partenaire supprimée');
    } catch (error) {
      toastError('Erreur lors de la suppression');
    }
  };

  const handleToggleAffiliateStatus = async (aff: AffiliateOffer) => {
    const newStatus = !aff.active;
    const confirmed = await confirm({
      title: `${newStatus ? 'Activer' : 'Désactiver'} l'offre partenaire`,
      message: `Voulez-vous vraiment ${newStatus ? 'activer' : 'désactiver'} cette offre partenaire ?`,
      confirmText: newStatus ? 'Activer' : 'Désactiver',
      type: 'warning',
    });
    if (!confirmed) return;
    try {
      await apiService.affiliates.update(aff.id, { active: newStatus });
      setAffiliates(prev => prev.map(a => a.id === aff.id ? { ...a, active: newStatus } : a));
      toastSuccess(`Offre partenaire ${newStatus ? 'activée' : 'désactivée'}`);
    } catch (error) {
      toastError('Erreur lors de la modification du statut');
    }
  };

  const generatePreview = async () => {
    setActionLoading(true);
    try {
      const [items, htmlResult] = await Promise.all([
        apiService.newsletters.preview(previewDepartment, previewCountry),
        apiService.newsletters.previewHtml(previewDepartment, previewCountry),
      ]);
      setGeneratedPreview(items as any);
      const normalizedHtml = htmlResult.html.replace(
        /src="\/uploads\//g,
        `src="${API_BASE}/uploads/`,
      );
      setPreviewHtml(normalizedHtml);
    } catch (error) {
      toastError('Erreur lors de la génération de la prévisualisation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCsvImport = async (file: File) => {
    setCsvImporting(true);
    setCsvImportResult(null);
    try {
      // TODO: Implement CSV import logic
      setCsvImportResult({ total: 0, created: 0, skipped: 0 });
      toastSuccess('Import CSV terminé');
    } catch (error) {
      toastError('Erreur lors de l\'import CSV');
    } finally {
      setCsvImporting(false);
    }
  };

  const downloadCsvTemplate = () => {
    const headers = ['title', 'body', 'cta', 'url', 'image', 'countries', 'departments', 'priority', 'active', 'rotation'];
    const example = [
      'Offre Spéciale -50%', 'Découvrez notre offre exceptionnelle sur tous nos produits', 'En savoir plus', 'https://example.com/offer1', 'https://example.com/img1.jpg', 'France', 'All', '1', 'true', 'true',
      'Vente Privée', 'Accès exclusif à nos ventes privées jusqu\'à dimanche minuit', 'Voir l\'offre', 'https://example.com/sale', 'https://example.com/img2.jpg', 'All', '33,75,69', '3', 'true', 'true',
    ];

    const csvContent = [
      headers.join(','),
      example.join(','),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'affiliations_template.csv';
    link.click();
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
      {/* CONFIG & SCHEDULE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900">{t('admin.news.schedule')}</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
            <tr>
              <th className="px-6 py-4">Country</th>
              <th className="px-6 py-4">Frequency</th>
              <th className="px-6 py-4">Day</th>
              <th className="px-6 py-4">Time</th>
              <th className="px-6 py-4">Timezone</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {newsletterConfigs.map((config) => (
              <tr key={config.id} className="hover:bg-slate-50/50">
                <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-slate-400" />
                  {config.country}
                </td>
                <td className="px-6 py-4">
                  <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-xs font-bold uppercase">
                    {config.frequency}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-700 font-medium">{config.day}</td>
                <td className="px-6 py-4 flex items-center gap-2 text-slate-700">
                  <Clock className="w-4 h-4 text-slate-400" />
                  {config.time}
                </td>
                <td className="px-6 py-4 text-slate-500 text-xs">{config.timezone}</td>
                <td className="px-6 py-4">
                  <div className={`w-3 h-3 rounded-full ${config.active ? 'bg-green-500' : 'bg-slate-300'}`}></div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="text-indigo-600 font-bold hover:underline text-xs">
                    Modifier
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TEMPLATES */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-500">Templates dynamiques</p>
            <h3 className="text-lg font-bold text-slate-900">Éditeur de templates</h3>
          </div>
          <button
            onClick={() => openTemplateModal()}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold uppercase tracking-wide text-slate-700 flex items-center gap-2 hover:bg-slate-50 transition"
          >
            <Plus className="w-4 h-4" />
            Créer un template
          </button>
        </div>
        <div className="p-6 space-y-4">
          {newsletterTemplates.length === 0 ? (
            <p className="text-sm text-slate-500">Aucun template enregistré pour le moment.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {newsletterTemplates.map((template) => (
                <div key={template.id} className="bg-slate-50 rounded-2xl border border-slate-100 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{template.name}</p>
                      <p className="text-xs text-slate-500">{template.slug}</p>
                    </div>
                    <span
                      className={`text-[11px] font-bold uppercase px-2 py-1 rounded-full ${
                        template.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {template.isActive ? 'Actif' : 'Brouillon'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mb-2">{template.description || 'Description absente'}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                    <span>Version {template.version}</span>
                    <span>Maj le {new Date(template.updatedAt).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleActivateTemplate(template)}
                      disabled={template.isActive || templateActionLoading}
                      className={`flex-1 px-3 py-1.5 text-xs font-bold rounded-lg text-white ${
                        template.isActive ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {template.isActive ? 'Déjà actif' : 'Activer'}
                    </button>
                    <button
                      onClick={() => openTemplateModal(template)}
                      className="flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      Modifier
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AFFILIATES & PREVIEW */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* AFFILIATE MANAGER */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-fit">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <div>
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-500" />
                {t('admin.affiliate.title')}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCsvModalOpen(true)}
                className="p-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg hover:bg-emerald-100 shadow-sm"
                title="Importer CSV"
              >
                <Upload className="w-4 h-4" />
              </button>
              <button
                onClick={handleCreateAffiliate}
                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 shadow-sm"
              >
                <Plus className="w-4 h-4 text-slate-600" />
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {affiliates.map((aff) => (
              <div key={aff.id} className="p-4 hover:bg-slate-50/50">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-slate-900 text-sm">{aff.title}</h4>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setViewAffiliate(aff)}
                      className="text-slate-400 hover:text-blue-600 p-1"
                      title="Voir les détails"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleEditAffiliate(aff)}
                      className="text-slate-400 hover:text-indigo-600 p-1"
                      title="Modifier"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleAffiliateStatus(aff)}
                      className={`${aff.active ? 'text-green-500 hover:text-green-700' : 'text-red-400 hover:text-red-600'} p-1`}
                      title={aff.active ? 'Désactiver' : 'Activer'}
                    >
                      {aff.active ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => handleDeleteAffiliate(aff.id)}
                      className="text-slate-400 hover:text-red-500 p-1"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2 mb-3">{aff.body}</p>
                <div className="flex items-center gap-2">
                  <span className="bg-green-100 text-green-700 text-[10px] font-bold px-1.5 py-0.5 rounded">
                    Prio: {aff.priority}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      aff.rotationEnabled === false ? 'bg-slate-100 text-slate-600' : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {aff.rotationEnabled === false ? 'Fixe' : 'Rotation'}
                  </span>
                  {aff.countries.map((c) => (
                    <span key={c} className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded border border-slate-200">
                      {c}
                    </span>
                  ))}
                  {(aff.departments && aff.departments.length > 0 ? aff.departments : ['All']).map((d) => (
                    <span key={`${aff.id}-${d}`} className="bg-blue-50 text-blue-700 text-[10px] px-1.5 py-0.5 rounded border border-blue-100">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PREVIEW & GENERATOR */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 relative">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              {t('admin.simulator.title')}
            </h3>
          </div>

          {/* Controls */}
          <div className="flex gap-4 mb-6">
            <select
              className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              value={previewCountry}
              onChange={(e) => setPreviewCountry(e.target.value)}
            >
              <option value="FR">France</option>
              <option value="BE">Belgique</option>
              <option value="US">Amerique</option>
            </select>
            <select
              className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              value={previewDepartment}
              onChange={(e) => setPreviewDepartment(e.target.value)}
            >
              <option value="33">33 - Gironde</option>
              <option value="75">75 - Paris</option>
              <option value="69">69 - Rhône</option>
              <option value="23">23 - Creuse (Vide)</option>
            </select>
            <button
              onClick={generatePreview}
              disabled={actionLoading}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 disabled:opacity-70 flex items-center gap-2"
            >
              {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shuffle className="w-4 h-4" />}
              Générer
            </button>
          </div>

          {/* Preview Container */}
          <div className="bg-slate-100 rounded-xl border border-slate-200 p-4 min-h-[400px]">
            {previewHtml ? (
              <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-100 text-center">
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Aperçu Newsletter</p>
                </div>
                <div className="p-4 bg-white">
                  <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
                    <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 mt-20">
                <Mail className="w-12 h-12 mb-2 opacity-20" />
                <p className="text-sm">Cliquez sur Générer pour prévisualiser le mix.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TEMPLATE MODAL */}
      {templateModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={closeTemplateModal}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">Templates dynamiques</p>
                <h3 className="text-2xl font-bold text-slate-900">
                  {editingTemplate ? 'Modifier le template' : 'Créer un template'}
                </h3>
              </div>
              <button onClick={closeTemplateModal} className="p-2 rounded-full hover:bg-slate-100 transition">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1">Nom</label>
                <input
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm"
                  placeholder="Newsletter France - Version Janvier"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1">Slug</label>
                <input
                  value={templateForm.slug}
                  onChange={(e) => setTemplateForm((prev) => ({ ...prev, slug: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm"
                  placeholder="newsletter-france"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase mb-1">Description</label>
                <input
                  value={templateForm.description}
                  onChange={(e) => setTemplateForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm"
                  placeholder="Entête officiel du département France"
                />
              </div>
            </div>

            <div>
              <TemplateEditor
                value={templateForm.html}
                onChange={(newValue) => setTemplateForm((prev) => ({ ...prev, html: newValue }))}
                label="Contenu HTML du template"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1">Texte brut (optionnel)</label>
              <textarea
                value={templateForm.text}
                onChange={(e) => setTemplateForm((prev) => ({ ...prev, text: e.target.value }))}
                rows={3}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 font-mono text-xs"
                placeholder="Texte alternatif pour les clients simples"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1">Variables JSON</label>
              <textarea
                value={templateForm.variables}
                onChange={(e) => setTemplateForm((prev) => ({ ...prev, variables: e.target.value }))}
                rows={3}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 font-mono text-xs"
                placeholder='{"title":"Newsletter France","items":[]}'
              />
              <p className="text-xs text-slate-400 mt-1">Les variables disponibles sont remplies automatiquement.</p>
            </div>

            <div className="flex justify-end gap-3">
              <button onClick={closeTemplateModal} className="px-4 py-2 rounded-xl text-sm font-bold border border-slate-200 hover:bg-slate-50">
                Annuler
              </button>
              <button
                onClick={handleSubmitTemplate}
                disabled={templateActionLoading}
                className="px-4 py-2 rounded-xl text-sm font-bold bg-slate-900 text-white flex items-center gap-2 disabled:opacity-60"
              >
                {templateActionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : editingTemplate ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW AFFILIATE MODAL */}
      {viewAffiliate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setViewAffiliate(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-lg">
                  <Briefcase className="w-5 h-5 text-indigo-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Détails de l'Offre</h3>
                  <p className="text-xs text-slate-500">Affiliation {viewAffiliate.id.slice(0, 8)}...</p>
                </div>
              </div>
              <button onClick={() => setViewAffiliate(null)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${viewAffiliate.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {viewAffiliate.active ? '✓ Active' : '✗ Inactive'}
                </span>
                <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded">Priorité: {viewAffiliate.priority}</span>
                {viewAffiliate.rotationEnabled ? (
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-1 rounded">Rotation activée</span>
                ) : (
                  <span className="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-1 rounded">Fixe</span>
                )}
              </div>

              <div>
                <h4 className="font-extrabold text-xl text-slate-900">{viewAffiliate.title}</h4>
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{viewAffiliate.body}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-1">Bouton CTA</p>
                  <p className="text-sm font-medium text-slate-900">{viewAffiliate.ctaText}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-1">URL de destination</p>
                  <a href={viewAffiliate.targetUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-indigo-600 hover:underline break-all">
                    {viewAffiliate.targetUrl}
                  </a>
                </div>
              </div>

              {viewAffiliate.imageUrl && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-2">Image</p>
                  <img src={viewAffiliate.imageUrl} alt={viewAffiliate.title} className="rounded-lg max-h-48 object-contain" />
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-2">Pays</p>
                  <div className="flex flex-wrap gap-1">
                    {viewAffiliate.countries.map((c) => (
                      <span key={c} className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded">{c}</span>
                    ))}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-2">Départements</p>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                    {(viewAffiliate.departments || ['All']).map((d) => (
                      <span key={d} className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded">{d}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
              <button onClick={() => setViewAffiliate(null)} className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50">
                Fermer
              </button>
              <button
                onClick={() => {
                  setViewAffiliate(null);
                  handleEditAffiliate(viewAffiliate);
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700"
              >
                Modifier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV IMPORT MODAL */}
      <CsvImportModal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onImport={handleCsvImport}
        onDownloadTemplate={downloadCsvTemplate}
        importing={csvImporting}
        importResult={csvImportResult}
      />
    </div>
  );
};
