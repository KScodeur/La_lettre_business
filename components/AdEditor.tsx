import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wand2,
  Image as ImageIcon,
  Loader2,
  Globe,
  Calendar,
  Link as LinkIcon,
  UploadCloud,
  X,
  MapPin,
  Users,
  Repeat,
  Crown,
} from 'lucide-react';
import { apiService, resolveAssetUrl } from '../services/apiService';
import { aiService } from '../services/aiService';
import AdPreview from './AdPreview';

const cn = (...classes: string[]) => classes.filter(Boolean).join(' ');

// Mock Data for Departments with Counts
const DEPARTMENTS_DATA = [
  { code: '33', name: 'Gironde', count: 14200 },
  { code: '75', name: 'Paris', count: 48500 },
  { code: '69', name: 'Rhône', count: 22100 },
  { code: '59', name: 'Nord', count: 18300 },
  { code: '13', name: 'Bouches-du-Rhône', count: 19800 },
  { code: '44', name: 'Loire-Atlantique', count: 11500 },
  { code: '31', name: 'Haute-Garonne', count: 13200 },
  { code: '06', name: 'Alpes-Maritimes', count: 15600 },
  { code: '38', name: 'Isère', count: 12800 },
  { code: '34', name: 'Hérault', count: 11200 },
];

export type AdEditorMode = 'CLIENT' | 'AFFILIATE';

export interface AdEditorData {
  campaignName: string;
  title: string;
  body: string;
  country: string;
  selectedDepartments: string[];
  sector?: string;
  price?: string;
  currency: string;
  cta: string;
  targetUrl: string;
  imageUrl: string;
  startDate: string;
  endDate: string;
  priority?: number;
  rotationEnabled?: boolean;
  active?: boolean;
  isPremium?: boolean;
}

interface AdEditorProps {
  mode: AdEditorMode;
  initialData?: Partial<AdEditorData>;
  onSave: (data: AdEditorData) => Promise<void>;
  onCancel: () => void;
  saveLabel?: string;
  isEditing?: boolean;
  isPublishing?: boolean;
  user?: any;
}

const AdEditor: React.FC<AdEditorProps> = ({
  mode,
  initialData,
  onSave,
  onCancel,
  saveLabel = 'Publier',
  isEditing = false,
  isPublishing = false,
  user,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [campaignType, setCampaignType] = useState<'spot' | 'network'>('spot');
  const [previewMode, setPreviewMode] = useState<'feed' | 'mail'>('feed');
  const [deviceMode, setDeviceMode] = useState<'mobile' | 'desktop'>('mobile');
  const [generatedVariants, setGeneratedVariants] = useState<any[]>([]);

  const currencies: Record<string, string> = {
    'France': '€',
    'USA': '$',
    'UK': '£',
    'Suisse': 'CHF',
    'Belgique': '€',
  };

  const defaultFormData: AdEditorData = {
    campaignName: '',
    title: '',
    body: '',
    country: 'France',
    selectedDepartments: ['33'],
    sector: 'Immobilier',
    price: '',
    currency: '€',
    cta: 'En savoir plus',
    targetUrl: '',
    imageUrl: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    priority: 5,
    rotationEnabled: true,
    active: true,
    isPremium: false,
  };

  const [formData, setFormData] = useState<AdEditorData>({
    ...defaultFormData,
    ...initialData,
  });

  useEffect(() => {
    if (initialData) {
      setFormData((prev) => ({
        ...prev,
        ...initialData,
        selectedDepartments: initialData.selectedDepartments || ['33'],
      }));
    }
  }, [initialData]);

  const estimatedAudience = useMemo(() => {
    return formData.selectedDepartments.reduce((acc, code) => {
      const dept = DEPARTMENTS_DATA.find((d) => d.code === code);
      return acc + (dept ? dept.count : 0);
    }, 0);
  }, [formData.selectedDepartments]);

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const country = e.target.value;
    setFormData((prev) => ({
      ...prev,
      country,
      currency: currencies[country] || '€',
      selectedDepartments: [],
    }));
  };

  const handleCampaignNameChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      campaignName: value,
      title: isEditing ? value : prev.title,
    }));
  };

  const handleDepartmentToggle = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (campaignType === 'spot') {
      setFormData((prev) => ({ ...prev, selectedDepartments: [value] }));
    } else {
      if (!formData.selectedDepartments.includes(value)) {
        setFormData((prev) => ({
          ...prev,
          selectedDepartments: [...prev.selectedDepartments, value],
        }));
      }
    }
  };

  const removeDepartment = (code: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedDepartments: prev.selectedDepartments.filter((c) => c !== code),
    }));
  };

  const handleAI = async () => {
    setLoadingAI(true);
    const mainDept =
      DEPARTMENTS_DATA.find((d) => d.code === formData.selectedDepartments[0])?.name ||
      'France';
    const variants = await aiService.generateVariants(
      formData.sector || 'Immobilier',
      mainDept
    );

    const enrichedVariants = variants.map((v) => ({
      ...v,
      price: Math.floor(Math.random() * 500) + 99,
      url: `https://example.com/${formData.sector?.toLowerCase()}`,
    }));

    setGeneratedVariants(enrichedVariants);
    setLoadingAI(false);
  };

  const applyVariant = (v: any) => {
    setFormData((prev) => ({
      ...prev,
      title: v.title,
      body: v.body,
      cta: v.cta,
      price: v.price?.toString() || prev.price,
      targetUrl: v.url || prev.targetUrl,
    }));
    setGeneratedVariants([]);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFormData((prev) => ({ ...prev, imageUrl: ev.target?.result as string }));
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    setSubmitError('');

    if (!formData.title || !formData.body) {
      setSubmitError('Veuillez remplir le titre et le texte.');
      return;
    }

    if (formData.selectedDepartments.length === 0) {
      setSubmitError('Veuillez sélectionner au moins un département.');
      return;
    }

    if (mode === 'CLIENT' && !formData.price) {
      setSubmitError('Veuillez remplir le prix.');
      return;
    }

    try {
      await onSave(formData);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erreur lors de la publication.";
      setSubmitError(message);
    }
  };

  const isAffiliate = mode === 'AFFILIATE';
  const hasCredits = user && user.credits > 0;
  const canPublish = isAffiliate || isEditing || hasCredits;

  return (
    <div className="flex flex-col xl:flex-row h-[calc(100vh-80px)] -m-6 bg-slate-50 relative">
      {/* --- LEFT COLUMN: EDITOR --- */}
      <div className="w-full xl:w-7/12 p-6 lg:p-10 overflow-y-auto border-r border-slate-200 bg-white">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEditing
                ? isAffiliate
                  ? "Modifier l'affiliation"
                  : "Modifier l'annonce"
                : isAffiliate
                ? "Nouvelle affiliation"
                : 'Créer une annonce'}
            </h2>
            <p className="text-slate-500 text-sm">
              {isAffiliate
                ? 'Offre interne pour combler les newsletters'
                : 'Créez votre annonce publicitaire'}
            </p>
          </div>
          {!isAffiliate && user && (
            <div className="flex items-center gap-4">
              <div className="bg-indigo-50 px-3 py-1.5 rounded-lg flex items-center gap-2 border border-indigo-100">
                <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                <span className="text-xs font-bold text-primary">
                  {user.credits} crédits
                </span>
              </div>
            </div>
          )}
        </div>

        {submitError && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 font-semibold max-w-3xl">
            {submitError}
          </div>
        )}

        <div className="space-y-8 max-w-3xl">
          {/* MODE SELECTION - CLIENT ONLY */}
          {mode === 'CLIENT' && (
            <div className="grid grid-cols-2 gap-4">
              <div
                onClick={() => {
                  setCampaignType('spot');
                  setFormData((prev) => ({
                    ...prev,
                    frequency: undefined,
                    selectedDepartments: ['33'],
                  }));
                }}
                className={cn(
                  'p-4 rounded-xl border-2 cursor-pointer transition flex flex-col gap-2 relative',
                  campaignType === 'spot'
                    ? 'border-primary bg-indigo-50'
                    : 'border-slate-200 hover:border-slate-300'
                )}
              >
                {campaignType === 'spot' && (
                  <div className="absolute top-2 right-2 w-4 h-4 bg-primary rounded-full border-2 border-white"></div>
                )}
                <MapPin className={cn('w-6 h-6', campaignType === 'spot' ? 'text-primary' : 'text-slate-400')} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Spot</h3>
                  <p className="text-xs text-slate-500">Un seul département</p>
                </div>
              </div>
              <div
                onClick={() => setCampaignType('network')}
                className={cn(
                  'p-4 rounded-xl border-2 cursor-pointer transition flex flex-col gap-2 relative',
                  campaignType === 'network'
                    ? 'border-primary bg-indigo-50'
                    : 'border-slate-200 hover:border-slate-300'
                )}
              >
                {campaignType === 'network' && (
                  <div className="absolute top-2 right-2 w-4 h-4 bg-primary rounded-full border-2 border-white"></div>
                )}
                <Globe className={cn('w-6 h-6', campaignType === 'network' ? 'text-primary' : 'text-slate-400')} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Multi-départements</h3>
                  <p className="text-xs text-slate-500">Plusieurs départements</p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: CONFIGURATION */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-primary font-bold text-sm">
                1
              </div>
              <h3 className="font-bold text-slate-900">Configuration</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  Nom de la campagne
                </label>
                <input
                  type="text"
                  placeholder="Ex: Summer Sales"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition font-medium"
                  value={formData.title || formData.campaignName}
                  onChange={(e) => handleCampaignNameChange(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  Pays
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                  <select
                    className="w-full pl-10 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                    value={formData.country}
                    onChange={handleCountryChange}
                  >
                    <option value="France">France</option>
                    <option value="Belgique">Belgique</option>
                    <option value="Suisse">Suisse</option>
                    <option value="Canada">Canada</option>
                  </select>
                </div>
              </div>

              {mode === 'CLIENT' && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                    Secteur
                  </label>
                  <select
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={formData.sector}
                    onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                  >
                    <option value="Immobilier">Immobilier & Construction</option>
                    <option value="Tech / Logiciel">SaaS & Tech</option>
                    <option value="Services">Services</option>
                    <option value="Retail">Commerce & Retail</option>
                  </select>
                </div>
              )}

              {/* ZONE SELECTION - DIFFERENT FOR CLIENT vs AFFILIATE */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  {isAffiliate
                    ? 'Zone d\'affichage (multizone possible)'
                    : 'Zone géographique'}
                </label>
                {isAffiliate ? (
                  <div>
                    <select
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none mb-2"
                      onChange={handleDepartmentToggle}
                      value={
                        formData.selectedDepartments.length === 1
                          ? formData.selectedDepartments[0]
                          : ''
                      }
                    >
                      <option value="" disabled>
                        Sélectionner un département...
                      </option>
                      <option value="All">Tous les départements</option>
                      {DEPARTMENTS_DATA.map((dept) => (
                        <option key={dept.code} value={dept.code}>
                          {dept.code} - {dept.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-slate-500 mt-1">
                      💡 Sélectionnez "Tous les départements" pour que l'offre s'affiche partout
                    </p>
                  </div>
                ) : (
                  <select
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    onChange={handleDepartmentToggle}
                    value={
                      campaignType === 'spot' && formData.selectedDepartments.length > 0
                        ? formData.selectedDepartments[0]
                        : ''
                    }
                  >
                    <option value="" disabled>
                      Sélectionner...
                    </option>
                    {DEPARTMENTS_DATA.map((dept) => (
                      <option key={dept.code} value={dept.code}>
                        {dept.code} - {dept.name} ({new Intl.NumberFormat('fr-FR').format(dept.count)}{' '}
                        pro)
                      </option>
                    ))}
                  </select>
                )}

                {(campaignType === 'network' || isAffiliate) &&
                  formData.selectedDepartments.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formData.selectedDepartments.map((code) => {
                        const dept =
                          code === 'All'
                            ? { code: 'All', name: 'Tous les départements', count: 0 }
                            : DEPARTMENTS_DATA.find((d) => d.code === code);
                        return (
                          <div
                            key={code}
                            className="bg-indigo-100 text-primary px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 animate-fade-in"
                          >
                            {dept ? `${code} - ${dept.name}` : code}
                            <button
                              onClick={() => removeDepartment(code)}
                              className="hover:text-indigo-800"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
              </div>

              {/* AUDIENCE INFO - CLIENT ONLY */}
              {mode === 'CLIENT' && (
                <div className="md:col-span-2 bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                  <div className="bg-blue-100 p-2 rounded-lg">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-900 text-sm mb-1">
                      Audience estimée
                    </h4>
                    <p className="text-sm text-blue-800 leading-snug">
                      {new Intl.NumberFormat('fr-FR').format(estimatedAudience)}{' '}
                      professionnels
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* STEP 2: CREATIVE CONTENT */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6">
              <button
                onClick={handleAI}
                disabled={loadingAI}
                className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-2 rounded-full font-bold text-sm shadow-lg hover:shadow-indigo-500/25 transition disabled:opacity-70 transform hover:-translate-y-0.5"
              >
                {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                <span> Générer avec l'IA</span>
              </button>
            </div>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-primary font-bold text-sm">
                2
              </div>
              <h3 className="font-bold text-slate-900">Contenu de l'annonce</h3>
            </div>

            {generatedVariants.length > 0 && (
              <div className="mb-6 grid gap-3 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 animate-fade-in-down">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-xs font-bold text-indigo-800 uppercase tracking-wide flex items-center gap-2">
                    <Wand2 className="w-3 h-3" /> Suggestions
                  </p>
                  <button
                    onClick={() => setGeneratedVariants([])}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {generatedVariants.map((v, i) => (
                    <div
                      key={i}
                      onClick={() => applyVariant(v)}
                      className="bg-white p-3 rounded-lg border border-indigo-100 hover:border-primary cursor-pointer transition shadow-sm hover:shadow-md group flex flex-col justify-between"
                    >
                      <div>
                        <span className="font-bold text-slate-900 text-sm line-clamp-2 mb-1 group-hover:text-primary transition">
                          {v.title}
                        </span>
                        <span className="text-slate-500 text-xs line-clamp-3 mb-2">{v.body}</span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-50 flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-700">
                          {v.price}
                          {formData.currency}
                        </span>
                        <span className="text-indigo-600 font-medium">Apply</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-5">
              <div>
                <div className="flex justify-between">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                    Titre de l'annonce
                  </label>
                  <span
                    className={`text-xs ${
                      formData.title.length > 60 ? 'text-red-500' : 'text-slate-400'
                    }`}
                  >
                    {formData.title.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="..."
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              {/* PRICE & CTA */}
              <div className="grid grid-cols-2 gap-5">
                {mode === 'CLIENT' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                      Prix
                    </label>
                    <div className="relative">
                      <div className="absolute left-3 top-3 text-slate-500 font-bold">
                        {formData.currency}
                      </div>
                      <input
                        type="number"
                        className="w-full pl-8 p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="499"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                    Bouton (CTA)
                  </label>
                  <select
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={formData.cta}
                    onChange={(e) => setFormData({ ...formData, cta: e.target.value })}
                  >
                    <option value="En savoir plus">En savoir plus</option>
                    <option value="Acheter maintenant">Acheter maintenant</option>
                    <option value="S'inscrire">S'inscrire</option>
                    <option value="Demander un devis">Demander un devis</option>
                    <option value="Voir l'offre">Voir l'offre</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                    Texte de l'annonce
                  </label>
                  <span
                    className={`text-xs ${
                      formData.body.length > 280 ? 'text-amber-500' : 'text-slate-400'
                    }`}
                  >
                    {formData.body.length}/280
                  </span>
                </div>
                <textarea
                  rows={5}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                  placeholder="..."
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  URL de destination
                </label>
                <div className="relative">
                  <LinkIcon className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                  <input
                    type="url"
                    className="w-full pl-10 p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-blue-600 underline-offset-2"
                    placeholder="https://votre-site.com/offre"
                    value={formData.targetUrl}
                    onChange={(e) => setFormData({ ...formData, targetUrl: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  Image
                </label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      const reader = new FileReader();
                      reader.onload = (ev) =>
                        setFormData((prev) => ({ ...prev, imageUrl: ev.target?.result as string }));
                      reader.readAsDataURL(e.dataTransfer.files[0]);
                    }
                  }}
                  className={cn(
                    'border-2 border-dashed rounded-xl p-8 text-center transition duration-200 cursor-pointer relative overflow-hidden group',
                    isDragOver
                      ? 'border-primary bg-indigo-50'
                      : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                  )}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />

                  {formData.imageUrl ? (
                    <div className="relative h-48 w-full group-hover:opacity-90 transition">
                      <img
                        src={resolveAssetUrl(formData.imageUrl)}
                        alt="Preview"
                        className="h-full w-full object-contain rounded-lg shadow-sm"
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto">
                        <UploadCloud className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-700">Glissez-déposez une image</p>
                        <p className="text-xs text-slate-400 mt-1">JPG, PNG, WEBP (Max 5Mo)</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* AFFILIATE-ONLY FIELDS */}
              {isAffiliate && (
                <div className="space-y-4">
                  <div className="border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-slate-900 mb-3">
                      Configuration de l'affiliation
                    </h4>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                          Priorité (1-10)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={formData.priority}
                          onChange={(e) =>
                            setFormData({ ...formData, priority: parseInt(e.target.value) })
                          }
                        />
                        <p className="text-xs text-slate-500 mt-1">
                          1 = haute priorité, 10 = basse priorité
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                          Rotation
                        </label>
                        <select
                          className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={formData.rotationEnabled ? 'rotate' : 'fixed'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              rotationEnabled: e.target.value === 'rotate',
                            })
                          }
                        >
                          <option value="rotate">Rotation active</option>
                          <option value="fixed">Ordre fixe</option>
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-slate-600 mt-4">
                      <input
                        type="checkbox"
                        checked={formData.active}
                        onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                      />
                      Offre active
                    </label>
                  </div>
                </div>
              )}

              {/* PREMIUM TOGGLE - CLIENT ONLY */}
              {mode === 'CLIENT' && (
                <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-4">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-100 rounded-lg">
                        <Crown className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-bold text-amber-900 text-sm">Offre Premium</p>
                        <p className="text-xs text-amber-700">
                          Positionnement prioritaire en haut des newsletters (+3 crédits)
                        </p>
                      </div>
                    </div>
                    <div className="relative">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={formData.isPremium}
                        onChange={(e) => setFormData({ ...formData, isPremium: e.target.checked })}
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                    </div>
                  </label>
                </div>
              )}
            </div>
          </section>

          {/* STEP 3: SCHEDULE - CLIENT ONLY */}
          {mode === 'CLIENT' && campaignType === 'network' && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-primary font-bold text-sm">
                  3
                </div>
                <h3 className="font-bold text-slate-900">Planification</h3>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                    Fréquence
                  </label>
                  <div className="relative">
                    <Repeat className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                    <select
                      className="w-full pl-10 p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={formData.frequency}
                      onChange={(e) =>
                        setFormData({ ...formData, frequency: e.target.value as any })
                      }
                    >
                      <option value="once">Une fois (Spot)</option>
                      <option value="weekly">Hebdomadaire</option>
                      <option value="monthly">Mensuel</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                    Date de début
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                    <input
                      type="date"
                      className="w-full pl-10 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Action Bar */}
        <div className="mt-10 pt-6 border-t border-slate-200 flex justify-end gap-4 pb-20">
          <button
            onClick={onCancel}
            className="px-6 py-3 font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            Annuler
          </button>

          {canPublish ? (
            <button
              onClick={handleSubmit}
              disabled={isPublishing}
              className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 shadow-xl shadow-slate-900/10 flex items-center gap-2 transform hover:-translate-y-1 transition disabled:opacity-70"
            >
              {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : saveLabel}
            </button>
          ) : (
            <button className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-hover shadow-xl shadow-indigo-500/20 flex items-center gap-2 transform hover:-translate-y-1 transition opacity-70 cursor-not-allowed">
              Crédits insuffisants
            </button>
          )}
        </div>
      </div>

      {/* --- RIGHT COLUMN: PREVIEW --- */}
      <div className="hidden xl:flex w-5/12 bg-slate-100 p-8 flex-col items-center border-l border-slate-200 relative">
        <div className="sticky top-8 w-full max-w-[420px]">
          {/* Toolbar */}
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-500 uppercase text-xs tracking-wider">
              Aperçu en direct
            </h3>
          </div>

          <AdPreview
            campaignName={formData.campaignName || formData.title}
            body={formData.body}
            imageUrl={formData.imageUrl}
            price={formData.price}
            currency={formData.currency}
            cta={formData.cta}
            targetUrl={formData.targetUrl}
            country={formData.country}
            deviceMode={deviceMode}
          />
        </div>
      </div>
    </div>
  );
};

export default AdEditor;
