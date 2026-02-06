
import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Shield,
  Users,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  Search,
  Filter,
  MoreVertical,
  Ban,
  Gift,
  X,
  DollarSign,
  FileText,
  MapPin,
  Loader2,
  Check,
  Eye,
  BarChart3,
  Map,
  Trophy,
  ArrowDown,
  ArrowUp,
  Calendar,
  Tag,
  Package,
  Plus,
  Trash2,
  Edit,
  Mail,
  Clock,
  Globe,
  Shuffle,
  Zap,
  Briefcase,
  Activity,
  CreditCard,
  PieChart as PieIcon,
  LayoutGrid,
  Upload,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  Legend,
  ComposedChart,
  Line,
} from 'recharts';
import { apiService, API_BASE } from '../services/apiService';
import { toastError, toastSuccess } from '../utils/toast';
import { useConfirm as useConfirmDialog } from '../components/ConfirmDialog';
import {
  Ad,
  AdStatus,
  InventoryStat,
  Transaction,
  User,
  UserRole,
  Pack,
  PromoCode,
  PromoType,
  NewsletterConfig,
  AffiliateOffer,
  NewsletterPreviewItem,
  FillRateData,
  NewsletterJobInfo,
  NewsletterTemplate,
  NewsletterAnalyticsStats,
} from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import CsvImportModal from '../components/CsvImportModal';
import { EmailProviderList } from '../components/EmailProviderList';
import { EmailProviderForm } from '../components/EmailProviderForm';
import TemplateEditor from '../components/TemplateEditor';
import { AdminModeration } from './admin/moderation/AdminModeration';

// --- MOCK DATA FOR CHARTS ---
// Les données sont maintenant chargées dynamiquement depuis l'API

// --- SUB COMPONENTS ---

const KpiCard = ({ icon: Icon, label, value, trend, colorClass, bgClass }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between hover:shadow-md transition duration-200">
    <div>
      <p className="text-sm font-bold text-slate-500 mb-1 uppercase tracking-wide">{label}</p>
      <h3 className="text-3xl font-extrabold text-slate-900">{value}</h3>
      {trend && (
        <div className={`flex items-center gap-1 text-xs font-bold mt-2 ${trend.startsWith('+') ? 'text-green-600' : 'text-red-500'}`}>
          {trend.startsWith('+') ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />}
          {trend} vs N-1
        </div>
      )}
    </div>
    <div className={`p-3 rounded-xl ${bgClass}`}>
      <Icon className={`w-6 h-6 ${colorClass}`} />
    </div>
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    'ACTIVE': 'bg-green-100 text-green-700',
    'BANNED': 'bg-red-100 text-red-700',
    'PENDING': 'bg-amber-100 text-amber-700',
    'PUBLISHED': 'bg-indigo-100 text-indigo-700',
    'REJECTED': 'bg-red-50 text-red-600',
    'COMPLETED': 'bg-emerald-50 text-emerald-600',
    'REFUNDED': 'bg-slate-100 text-slate-500'
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  );
};

const FillRateBar = ({ percentage }: { percentage: number }) => {
  let color = 'bg-green-500';
  if (percentage >= 50) color = 'bg-yellow-500';
  if (percentage >= 80) color = 'bg-red-500';

  return (
    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }}></div>
    </div>
  );
};

const templateFormInitialState = {
  name: '',
  slug: '',
  description: '',
  html: '',
  text: '',
  variables: '{}',
};

type DetailModalProps = {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

const DetailModal = ({ isOpen, title, onClose, children }: DetailModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-3xl rounded-3xl bg-white shadow-2xl outline-none"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button
            onClick={onClose}
            type="button"
            className="text-slate-400 hover:text-slate-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-6 space-y-6">{children}</div>
      </div>
    </div>
  );
};

type UserEditFormState = {
  name: string;
  email: string;
  role: UserRole;
  companyName: string;
  address: string;
  siret: string;
  vatNumber: string;
};

const userEditFormInitialState: UserEditFormState = {
  name: '',
  email: '',
  role: UserRole.ADVERTISER,
  companyName: '',
  address: '',
  siret: '',
  vatNumber: '',
};

const USER_ROLE_OPTIONS = Object.values(UserRole) as UserRole[];

type AdminTopClient = User & {
  ads?: { id: string; status?: string }[];
  transactions?: Array<{
    id: string;
    amount: number;
    status: string;
    createdAt: string;
  }>;
};

type SelectedClientProfile = {
  id: string;
  name?: string;
  companyName?: string;
  email?: string;
  totalSpent?: number;
  credits?: number;
};

const euroFormatter = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
});

// --- MAIN ADMIN PAGE ---

const Admin = () => {
  const { tab } = useParams<{ tab: string }>();
  const activeTab = (tab || 'overview') as 'overview' | 'inventory' | 'newsletters' | 'email-providers' | 'offers' | 'moderation' | 'users' | 'finance';
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const { t } = useLanguage();
  const { confirm: confirmDialog } = useConfirmDialog();


  // Data State
  const [users, setUsers] = useState<User[]>([]);
  const [topClients, setTopClients] = useState<AdminTopClient[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [inventory, setInventory] = useState<InventoryStat[]>([]);
  const [inventoryPeriod, setInventoryPeriod] = useState<'next_week' | 'next_month'>('next_week');
  const [fillRateData, setFillRateData] = useState<FillRateData[]>([]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [selectedClient, setSelectedClient] = useState<SelectedClientProfile | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Analytics state
  const [revenueData, setRevenueData] = useState<Array<{ name: string; value: number }>>([]);
  const [adsDistributionData, setAdsDistributionData] = useState<Array<{ name: string; value: number; color: string }>>([]);
  const [sectorDistributionData, setSectorDistributionData] = useState<Array<{ name: string; value: number; color: string }>>([]);

  const [newsletterConfigs, setNewsletterConfigs] = useState<NewsletterConfig[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliateOffer[]>([]);
  const [generatedPreview, setGeneratedPreview] = useState<NewsletterPreviewItem[]>([]);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewDepartment, setPreviewDepartment] = useState('33');
  const [previewCountry, setPreviewCountry] = useState('FR');
  const [newsletterJobs, setNewsletterJobs] = useState<NewsletterJobInfo[]>([]);
  const [selectedNewsletterJobId, setSelectedNewsletterJobId] = useState<string | null>(null);
  const [newsletterStats, setNewsletterStats] = useState<NewsletterAnalyticsStats | null>(null);
  const [newsletterStatsLoading, setNewsletterStatsLoading] = useState(false);
  const [newsletterStatsError, setNewsletterStatsError] = useState<string | null>(null);
  const [newsletterTemplates, setNewsletterTemplates] = useState<NewsletterTemplate[]>([]);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<NewsletterTemplate | null>(null);
  const [templateForm, setTemplateForm] = useState(templateFormInitialState);
  const [templateActionLoading, setTemplateActionLoading] = useState(false);

  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [creditAmount, setCreditAmount] = useState(1);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<UserEditFormState>(userEditFormInitialState);
  const [userActionLoading, setUserActionLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [packModalOpen, setPackModalOpen] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPack, setEditingPack] = useState<Pack | null>(null);

  const [packForm, setPackForm] = useState<Partial<Pack>>({ name: '', price: 0, credits: 1, description: '', features: [], isPopular: false });
  const [promoForm, setPromoForm] = useState<Partial<PromoCode>>({ code: '', type: PromoType.PERCENT, value: 10, maxUses: undefined, expirationDate: undefined, active: true, currentUses: 0 });

  // CSV Import state
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvImportResult, setCsvImportResult] = useState<{ total: number; created: number; skipped: number; errors?: any[] } | null>(null);
  const [csvImporting, setCsvImporting] = useState(false);

  const formatPercentage = (value?: number) => (typeof value === 'number' ? `${value.toFixed(1)}%` : '-');

  const selectedClientTransactions = useMemo(() => {
    if (!selectedClient) return [];
    const lowerEmail = selectedClient.email?.toLowerCase();
    return transactions.filter(
      (tx) =>
        (selectedClient.id && tx.userId === selectedClient.id) ||
        (lowerEmail && tx.userEmail?.toLowerCase() === lowerEmail)
    );
  }, [selectedClient, transactions]);

  const selectedClientAdsCount = useMemo(() => {
    if (!selectedClient?.email) return 0;
    const targetEmail = selectedClient.email.toLowerCase();
    return ads.filter((ad) => ad.userEmail?.toLowerCase() === targetEmail).length;
  }, [ads, selectedClient]);

  const selectedClientLifetime = useMemo(() => {
    if (!selectedClient) return 0;
    if (typeof selectedClient.totalSpent === 'number') return selectedClient.totalSpent;
    return selectedClientTransactions.reduce((sum, tx) => sum + tx.amount, 0);
  }, [selectedClient, selectedClientTransactions]);

  const resetPackForm = () => {
    setEditingPack(null);
    setPackForm({ name: '', price: 0, credits: 1, description: '', features: [], isPopular: false });
  };

  const resetPromoForm = () => {
    setPromoForm({ code: '', type: PromoType.PERCENT, value: 10, maxUses: undefined, expirationDate: undefined, active: true, currentUses: 0 });
  };

  const handleSelectClient = useCallback((client: SelectedClientProfile) => {
    setSelectedClient({
      id: client.id,
      name: client.name,
      companyName: client.companyName,
      email: client.email,
      totalSpent: client.totalSpent,
      credits: client.credits,
    });
  }, []);

  const selectClientById = useCallback(
    (userId?: string, fallbackEmail?: string) => {
      const identifier = userId || fallbackEmail;
      if (!identifier) return;
      const existingTopClient = topClients.find((client) => client.id === userId);
      if (existingTopClient) {
        handleSelectClient(existingTopClient);
        return;
      }
      const existingUser = users.find((user) => user.id === userId);
      if (existingUser) {
        handleSelectClient(existingUser);
        return;
      }
      setSelectedClient({ id: identifier, email: fallbackEmail, name: fallbackEmail });
    },
    [handleSelectClient, topClients, users],
  );

  const closeClientDetail = useCallback(() => setSelectedClient(null), []);

  const handleTransactionClick = useCallback((tx: Transaction) => {
    setSelectedTransaction(tx);
  }, []);

  const closeTransactionModal = useCallback(() => setSelectedTransaction(null), []);

  const refreshTemplates = useCallback(async () => {
    try {
      const templates = await apiService.newsletters.templates.list();
      setNewsletterTemplates(templates);
    } catch (error) {
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [u, p, pr, nc, aff, adList, txs, fr, analytics, topC, inv, newsletterJobList] = await Promise.all([
        apiService.users.list(),
        apiService.packs.list(),
        apiService.promos.list(),
        apiService.newsletters.configs(),
        apiService.affiliates.list(),
        apiService.admin.listAds(),
        apiService.admin.listTransactions(),
        apiService.admin.fillRate(),
        apiService.admin.analytics(),
        apiService.admin.topClients(),
        apiService.admin.inventory(inventoryPeriod),
        apiService.newsletters.jobs(),
      ]);
      setUsers(u);
      setTopClients(topC as AdminTopClient[]);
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
      setTransactions(
        txs.map((tx: any) => ({
          id: tx.id,
          userId: tx.user?.id ?? '',
          userEmail: tx.user?.email ?? 'unknown',
          amount: tx.amount,
          credits: tx.credits,
          date: new Date(tx.createdAt).toLocaleDateString('fr-FR'),
          status: tx.status,
          packName: tx.pack?.name ?? 'N/A',
        }))
      );
      setInventory(inv);
      setFillRateData(fr);
      setPacks(p.map(pack => ({
        ...pack,
        features: pack.features.map(feature => feature.label)
      })));
      setPromos(pr);
      setNewsletterConfigs(nc);
      setAffiliates(aff);
      setNewsletterJobs(newsletterJobList);
      setSelectedNewsletterJobId((prev) => prev ?? newsletterJobList[0]?.id ?? null);
      await refreshTemplates();

      // Analytics data
      setRevenueData(analytics.revenue);
      setAdsDistributionData(analytics.adsDistribution);
      setSectorDistributionData(analytics.sectorDistribution);
    } catch (error) {
      setLoadError('Chargement impossible. Verifiez la connexion ou le serveur.');
    } finally {
      setLoading(false);
    }
  }, [inventoryPeriod, refreshTemplates]);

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
      } catch (error) {
        toastError("Variables JSON invalide");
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
        toastSuccess("Template mis à jour");
      } else {
        await apiService.newsletters.templates.create(payload);
        toastSuccess("Template créé");
      }

      await refreshTemplates();
      closeTemplateModal();
    } catch (error) {
      toastError("Impossible d'enregistrer le template");
    } finally {
      setTemplateActionLoading(false);
    }
  }, [editingTemplate, templateForm, refreshTemplates, closeTemplateModal]);

  const handleActivateTemplate = useCallback(
    async (template: NewsletterTemplate) => {
      if (template.isActive) return;
      setTemplateActionLoading(true);
      try {
        await apiService.newsletters.templates.activate(template.id);
        toastSuccess(`${template.name} est maintenant actif`);
        await refreshTemplates();
      } catch (error) {
        toastError("Impossible d'activer ce template");
      } finally {
        setTemplateActionLoading(false);
      }
    },
    [refreshTemplates],
  );

  useEffect(() => {
    loadData();
  }, [inventoryPeriod, loadData]);

  useEffect(() => {
    const fetchNewsletterStats = async () => {
      if (!selectedNewsletterJobId) {
        setNewsletterStats(null);
        return;
      }

      setNewsletterStatsLoading(true);
      setNewsletterStatsError(null);
      try {
        const stats = await apiService.analytics.newsletterStats(selectedNewsletterJobId);
        setNewsletterStats(stats);
      } catch (error) {
        setNewsletterStats(null);
        setNewsletterStatsError('Impossible de charger les statistiques de la newsletter.');
      } finally {
        setNewsletterStatsLoading(false);
      }
    };

    fetchNewsletterStats();
  }, [selectedNewsletterJobId]);

  const pendingAds = ads.filter(ad => ad.status === AdStatus.PENDING);

  const filteredUsers = useMemo(() => {
    const term = userSearchTerm.trim().toLowerCase();
    if (!term) {
      return users;
    }
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term),
    );
  }, [users, userSearchTerm]);

  const selectUsers = useMemo(() => {
    if (selectedUser && !filteredUsers.find((user) => user.id === selectedUser.id)) {
      return [selectedUser, ...filteredUsers];
    }
    return filteredUsers;
  }, [filteredUsers, selectedUser]);

  // --- ACTIONS ---

  const handleModeration = async (status: AdStatus, ad?: Ad) => {
    const target = ad ?? selectedAd;
    if (!target) return;
    setActionLoading(true);
    try {
      const updated = await apiService.admin.updateAdStatus(target.id, status);
      setAds(ads.map(a => a.id === target.id ? { ...a, status: (updated as any).status } : a));
      setSelectedAd(null);
    } finally {
      setActionLoading(false);
    }
  };

  const updateUserInList = (updated: User) => {
    setUsers((prev) => prev.map((user) => (user.id === updated.id ? updated : user)));
  };

  const syncEditingFormWithUser = (user: User) => {
    setEditForm({
      name: user.name,
      email: user.email,
      role: user.role,
      companyName: user.companyName ?? '',
      address: user.address ?? '',
      siret: user.siret ?? '',
      vatNumber: user.vatNumber ?? '',
    });
  };

  const handleStartEditing = (user: User | null) => {
    if (!user) return;
    setSelectedUser(user);
    setEditingUser(user);
    syncEditingFormWithUser(user);
  };

  const handleCancelEditing = () => {
    setEditingUser(null);
    setEditForm(userEditFormInitialState);
  };

  const handleSelectUser = (user: User | null) => {
    setSelectedUser(user);
    if (editingUser && user?.id !== editingUser.id) {
      handleCancelEditing();
    }
  };

  const handleSaveUser = async () => {
    if (!editingUser) return;
    const trimmedName = editForm.name.trim();
    const trimmedEmail = editForm.email.trim();
    if (!trimmedName || !trimmedEmail) {
      toastError('Le nom et l\'email sont obligatoires.');
      return;
    }
    const payload: Partial<User> = {};
    if (trimmedName !== editingUser.name) payload.name = trimmedName;
    if (trimmedEmail !== editingUser.email) payload.email = trimmedEmail;
    if (editForm.role !== editingUser.role) payload.role = editForm.role;
    const companyName = editForm.companyName.trim();
    if (companyName !== (editingUser.companyName ?? '')) payload.companyName = companyName;
    const address = editForm.address.trim();
    if (address !== (editingUser.address ?? '')) payload.address = address;
    const siret = editForm.siret.trim();
    if (siret !== (editingUser.siret ?? '')) payload.siret = siret;
    const vatNumber = editForm.vatNumber.trim();
    if (vatNumber !== (editingUser.vatNumber ?? '')) payload.vatNumber = vatNumber;
    if (!Object.keys(payload).length) {
      toastError('Aucune modification détectée.');
      return;
    }
    setUserActionLoading(true);
    try {
      const updated = await apiService.admin.updateUser(editingUser.id, payload);
      updateUserInList(updated);
      setSelectedUser(updated);
      handleCancelEditing();
      toastSuccess('Informations utilisateur mises à jour.');
    } catch (error) {
      toastError('Impossible de sauvegarder l\'utilisateur.');
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleBanUser = async (user: User) => {
    const status = user.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE';
    const confirmed = await confirmDialog({
      title: status === 'BANNED' ? 'Bannir l\'utilisateur' : 'Débannir l\'utilisateur',
      message: `Voulez-vous vraiment ${status === 'BANNED' ? 'bannir' : 'débanir'} ${user.name} ?`,
      confirmText: status === 'BANNED' ? 'Bannir' : 'Débanir',
      type: 'danger',
    });
    if (!confirmed) return;
    setUserActionLoading(true);
    try {
      const updated = await apiService.users.updateStatus(user.id, status);
      updateUserInList(updated);
      setSelectedUser(updated);
      if (editingUser?.id === updated.id) {
        setEditingUser(updated);
        syncEditingFormWithUser(updated);
      }
      toastSuccess(`Utilisateur ${status === 'BANNED' ? 'banni' : 'débanni'} avec succès`);
    } catch (error) {
      toastError('Impossible de mettre à jour le statut de l\'utilisateur.');
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleAddCredits = async () => {
    if (!selectedUser) return;
    setUserActionLoading(true);
    try {
      const updated = await apiService.admin.addUserCredits(selectedUser.id, creditAmount);
      updateUserInList(updated);
      setSelectedUser(updated);
      if (editingUser?.id === updated.id) {
        setEditingUser(updated);
        syncEditingFormWithUser(updated);
      }
      toastSuccess(`+${creditAmount} crédits ajoutés à ${updated.name}`);
      setCreditAmount(1);
    } catch (error) {
      toastError('Impossible d\'ajouter les crédits.');
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleSavePack = async () => {
    setActionLoading(true);
    const newPack: Pack = {
      id: editingPack ? editingPack.id : `pack_${Math.random().toString(36).substr(2, 9)}`,
      name: packForm.name || 'New Pack',
      price: Number(packForm.price),
      credits: Number(packForm.credits),
      description: packForm.description || '',
      features: packForm.features || [],
      isPopular: packForm.isPopular
    };
    setPacks(prev => editingPack ? prev.map(p => p.id === editingPack.id ? newPack : p) : [...prev, newPack]);
    setPackModalOpen(false);
    resetPackForm();
    setActionLoading(false);
  };

  const handleDeletePack = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Supprimer le pack',
      message: 'Êtes-vous sûr de vouloir supprimer ce pack ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });
    if (!confirmed) return;
    setPacks(prev => prev.filter(p => p.id !== id));
    toastSuccess('Pack supprimé avec succès');
  };

  const handleSavePromo = async () => {
    setActionLoading(true);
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
    setPromoModalOpen(false);
    resetPromoForm();
    setActionLoading(false);
  };

  const handleDeletePromo = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Supprimer le code promo',
      message: 'Êtes-vous sûr de vouloir supprimer ce code promo ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });
    if (!confirmed) return;
    await apiService.promos.remove(id);
    setPromos(prev => prev.filter(p => p.id !== id));
    toastSuccess('Code promo supprimé avec succès');
  };

  const handleEditAffiliate = (aff: AffiliateOffer) => {
    navigate('/admin/create-affiliate', { state: { editAffiliate: aff, returnTab: activeTab } });
  };

  const handleCreateAffiliate = () => {
    navigate('/admin/create-affiliate', { state: { returnTab: activeTab } });
  };

  const handleDeleteAffiliate = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Supprimer l\'offre partenaire',
      message: 'Êtes-vous sûr de vouloir supprimer cette offre partenaire ?',
      confirmText: 'Supprimer',
      type: 'danger',
    });
    if (!confirmed) return;
    await apiService.affiliates.remove(id);
    setAffiliates(prev => prev.filter(a => a.id !== id));
    toastSuccess('Offre partenaire supprimée avec succès');
  };

  const handleToggleAffiliateStatus = async (aff: AffiliateOffer) => {
    const newStatus = !aff.active;
    const confirmed = await confirmDialog({
      title: `${newStatus ? 'Activer' : 'Désactiver'} l'offre partenaire`,
      message: `Voulez-vous vraiment ${newStatus ? 'activer' : 'désactiver'} cette offre partenaire ?`,
      confirmText: newStatus ? 'Activer' : 'Désactiver',
      type: 'warning',
    });
    if (!confirmed) return;
    try {
      await apiService.affiliates.update(aff.id, { active: newStatus });
      setAffiliates(prev => prev.map(a => a.id === aff.id ? { ...a, active: newStatus } : a));
      toastSuccess(`Offre partenaire ${newStatus ? 'activée' : 'désactivée'} avec succès`);
    } catch (error) {
      toastError('Erreur lors de la modification du statut');
    }
  };

  const [viewAffiliate, setViewAffiliate] = useState<AffiliateOffer | null>(null);

  // Email Providers states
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
    // Rafraîchir les données si nécessaire
  };

  const handleProviderCancel = () => {
    setShowProviderModal(false);
    setEditingProvider(null);
  };

  const handleRefundTransaction = async (id: string) => {
    const confirmed = await confirmDialog({
      title: 'Rembourser la transaction',
      message: 'Êtes-vous sûr de vouloir marquer cette transaction comme remboursée ?',
      confirmText: 'Rembourser',
      type: 'danger',
    });
    if (!confirmed) return;
    setActionLoading(true);
    try {
      await apiService.admin.refundTransaction(id);
      setTransactions(transactions.map(tx => tx.id === id ? { ...tx, status: 'REFUNDED' } : tx));
      toastSuccess('Transaction remboursée avec succès');
    } catch (error) {
      toastError('Erreur lors du remboursement');
    } finally {
      setActionLoading(false);
    }
  };

  const generatePreview = async () => {
    setGeneratedPreview([]);
    setPreviewHtml('');
    setActionLoading(true);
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
    setActionLoading(false);
  };

  // CSV Import handlers
  const handleCsvImport = async (file: File) => {
    setCsvImporting(true);
    setCsvImportResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE}/affiliates/import/csv`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'X-Admin-Import-Token': 'test-import-token-12345',
        },
        body: formData,
      });

      if (!response.ok) {
        const errorPayload = await response.json().catch(() => null);
        const message =
          errorPayload?.error ||
          errorPayload?.message ||
          errorPayload?.details?.error ||
          'Erreur lors de l\'import';
        throw new Error(message);
      }

      const result = await response.json();
      setCsvImportResult(result);

      // Rafraîchir la liste des affiliations si succès
      if (result.created > 0) {
        const updatedAffiliates = await apiService.affiliates.list();
        setAffiliates(updatedAffiliates);
      }
    } catch (error) {
      toastError(error instanceof Error ? error.message : 'Erreur lors de l\'import');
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

  if (loading) return <div className="flex h-96 items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-indigo-600" /></div>;
  if (loadError) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm max-w-md">
          <div className="mx-auto mb-3 w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <p className="font-bold text-slate-900 mb-1">Erreur de chargement</p>
          <p className="text-sm text-slate-500 mb-4">{loadError}</p>
          <button onClick={loadData} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800">
            Reessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-slate-900 text-white rounded-xl shadow-lg shadow-slate-900/20">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">{t('admin.title')}</h1>
            <p className="text-slate-500 font-medium">Supervision globale et surveillance</p>
          </div>
        </div>
      </div>

      {/* --- OVERVIEW TAB --- */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-fade-in">

          {/* TOP KPI CARDS */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <KpiCard icon={DollarSign} label="Revenus mensuels" value="12,450 €" trend="+15%" colorClass="text-emerald-600" bgClass="bg-emerald-50" />
            <KpiCard icon={Users} label="Nombre d'utilisateurs" value={users.length} trend="+8%" colorClass="text-blue-600" bgClass="bg-blue-50" />
            <KpiCard icon={FileText} label="Annonces actives" value={ads.filter(a => a.status === AdStatus.PUBLISHED).length} trend="+24%" colorClass="text-indigo-600" bgClass="bg-indigo-50" />
            <KpiCard icon={AlertCircle} label="En attente de révision" value={pendingAds.length} colorClass="text-amber-600" bgClass="bg-amber-50" />
          </div>

          {/* CHARTS ROW */}
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Revenue Chart */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Revenue Evolution</h3>
                  <p className="text-sm text-slate-500">Gross transaction volume (6 months)</p>
                </div>
                <select className="text-sm bg-slate-50 border border-slate-200 rounded-lg p-2">
                  <option>Last 6 months</option>
                  <option>Last Year</option>
                </select>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.1} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} tickFormatter={(val) => `${val}€`} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value) => [`${value} €`, 'Revenue']}
                    />
                    <Area type="monotone" dataKey="value" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Ad Distribution */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-900 text-lg mb-2">Campaign Type</h3>
              <p className="text-sm text-slate-500 mb-6">Active volume by type</p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={adsDistributionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {adsDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none' }} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* LISTS ROW */}
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="lg:col-span-2 text-xs italic text-slate-500">
              Cliquez sur un client ou une transaction pour afficher la fiche complète (paiements, crédits et annonces).
            </div>
            {/* Recent Transactions */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-slate-400" />
                  Recent Transactions
                </h3>
                <button className="text-xs font-bold text-indigo-600 hover:text-indigo-800">View All</button>
              </div>
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {transactions.slice(0, 5).map(tx => (
                  <div
                    key={tx.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleTransactionClick(tx)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        handleTransactionClick(tx);
                      }
                    }}
                    className="p-4 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.status === 'COMPLETED' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{tx.userEmail}</p>
                        <p className="text-xs text-slate-500">{tx.packName} • {tx.date}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900 text-sm">+{tx.amount} €</p>
                      <span className={`text-[10px] font-bold uppercase ${tx.status === 'COMPLETED' ? 'text-green-600' : 'text-red-500'}`}>{tx.status}</span>
                      {tx.status === 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleRefundTransaction(tx.id);
                          }}
                          className="block text-[10px] font-bold text-amber-600 hover:text-amber-700 mt-1"
                          disabled={actionLoading}
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Clients */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-500" />
                    Top Clients
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Cliquer pour consulter le détail de paiement, les crédits et les annonces associées.
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {topClients.map((client, index) => (
                  <div
                    key={client.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectClient(client)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        handleSelectClient(client);
                      }
                    }}
                    className="p-4 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{client.companyName || client.name}</p>
                        <p className="text-xs text-slate-500">{client.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900 text-sm">{euroFormatter.format(client.totalSpent || 0)}</p>
                      <p className="text-xs text-slate-500">Lifetime Value</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wide">Analytics newsletter</p>
                <h3 className="text-lg font-bold text-slate-900">Dernier envoi</h3>
              </div>
              <select
                className="p-2 border border-slate-200 rounded-lg text-sm bg-slate-50 min-w-[220px]"
                value={selectedNewsletterJobId ?? ''}
                onChange={(event) => setSelectedNewsletterJobId(event.target.value || null)}
              >
                <option value="" disabled={newsletterJobs.length > 0}>
                  {newsletterJobs.length > 0 ? 'Choisir un job' : 'Aucun job enregistré'}
                </option>
                {newsletterJobs.map((job) => {
                  const statusLabels: Record<string, string> = {
                    'QUEUED': 'En file',
                    'SENDING': 'Envoi en cours',
                    'SENT': 'Envoyé',
                    'FAILED': 'Échoué',
                    'GENERATING': 'Génération en cours',
                  };
                  return (
                    <option key={job.id} value={job.id}>
                      {statusLabels[job.status] || job.status} — {new Date(job.scheduledAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </option>
                  );
                })}
              </select>
            </div>

            {newsletterStatsLoading ? (
              <div className="text-sm text-slate-500">Chargement des KPIs...</div>
            ) : newsletterStats ? (
              <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
                <KpiCard label="Emails envoyés" value={newsletterStats.totalSent} icon={Mail} bgClass="bg-slate-100" colorClass="text-slate-500" />
                <KpiCard label="Ouvertures" value={newsletterStats.uniqueOpens} icon={Eye} bgClass="bg-slate-100" colorClass="text-slate-500" />
                <KpiCard label="Clics" value={newsletterStats.uniqueClicks} icon={BarChart3} bgClass="bg-slate-100" colorClass="text-slate-500" />
                <KpiCard label="Taux ouverture" value={formatPercentage(newsletterStats.openRate)} icon={TrendingUp} bgClass="bg-emerald-50" colorClass="text-emerald-600" />
                <KpiCard label="Taux clic" value={formatPercentage(newsletterStats.clickRate)} icon={Zap} bgClass="bg-amber-50" colorClass="text-amber-600" />
              </div>
            ) : (
              <div className="text-sm text-slate-500">
                {newsletterStatsError ?? (newsletterJobs.length === 0 ? 'Aucun job de newsletter disponible pour le moment.' : 'Sélectionnez un job pour afficher les KPIs.')}
              </div>
            )}

            {newsletterStats && (
              <div className="text-xs text-slate-500 border-t border-slate-100 pt-3 flex flex-wrap gap-3">
                <span>
                  Envoyé le {new Date(newsletterStats.scheduledAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
                <span>
                  Statut : <strong>{(() => {
                    const statusLabels: Record<string, string> = {
                      'QUEUED': 'En file',
                      'SENDING': 'Envoi en cours',
                      'SENT': 'Envoyé',
                      'FAILED': 'Échoué',
                      'GENERATING': 'Génération en cours',
                    };
                    return statusLabels[newsletterStats.status] || newsletterStats.status;
                  })()}</strong>
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- INVENTORY TAB --- */}
      {activeTab === 'inventory' && (
        <div className="space-y-8 animate-fade-in">

          {/* Header Controls */}
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Map className="w-5 h-5 text-indigo-500" />
              Inventaire & Disponibilités
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-slate-500">Période :</span>
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setInventoryPeriod('next_week')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${inventoryPeriod === 'next_week' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Semaine pro.
                </button>
                <button
                  onClick={() => setInventoryPeriod('next_month')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${inventoryPeriod === 'next_month' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Mois pro.
                </button>
              </div>
            </div>
          </div>

          {/* KPIs Global */}
          <div className="grid md:grid-cols-3 gap-6">
            {(() => {
              const totalCap = inventory.reduce((acc, curr) => acc + curr.capacity, 0);
              const totalBooked = inventory.reduce((acc, curr) => acc + curr.booked, 0);
              const avgFillRate = totalCap > 0 ? Math.round((totalBooked / totalCap) * 100) : 0;

              return (
                <>
                  <KpiCard icon={Activity} label="Taux Remplissage Global" value={`${avgFillRate}%`} colorClass={avgFillRate > 80 ? 'text-red-600' : 'text-green-600'} bgClass={avgFillRate > 80 ? 'bg-red-50' : 'bg-green-50'} />
                  <KpiCard icon={LayoutGrid} label="Slots Disponibles" value={totalCap - totalBooked} trend={`/${totalCap} Total`} colorClass="text-indigo-600" bgClass="bg-indigo-50" />
                  <KpiCard icon={DollarSign} label="Revenus Sécurisés" value={`${inventory.reduce((acc, curr) => acc + curr.revenue, 0)} €`} colorClass="text-amber-600" bgClass="bg-amber-50" />
                </>
              );
            })()}
          </div>

          {/* Graphical Analysis */}
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Saturation Chart */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="mb-6">
                <h3 className="font-bold text-slate-900 text-lg">Zones sous tension</h3>
                <p className="text-sm text-slate-500">Départements avec le taux de réservation le plus élevé.</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={inventory.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis dataKey="departmentCode" type="category" width={40} tick={{ fontSize: 12, fontWeight: 'bold', fill: '#64748B' }} />
                    <Tooltip
                      cursor={{ fill: 'transparent' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ color: '#1E293B', fontWeight: 'bold' }}
                      formatter={(value: any, name: any) => name === 'fillRate' ? [`${value}%`, 'Remplissage'] : [value, name]}
                    />
                    <Bar dataKey="fillRate" barSize={20} radius={[0, 4, 4, 0]}>
                      {inventory.slice(0, 8).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fillRate > 80 ? '#EF4444' : entry.fillRate > 50 ? '#F59E0B' : '#10B981'} />
                      ))}
                    </Bar>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Sector Breakdown */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="mb-6">
                <h3 className="font-bold text-slate-900 text-lg">Demande par Secteur</h3>
                <p className="text-sm text-slate-500">Répartition des annonces.</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sectorDistributionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {sectorDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none' }} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detailed Inventory Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-slate-500" />
                Détail par Département
              </h3>
              <button className="text-xs font-bold text-indigo-600 hover:text-indigo-800">Exporter CSV</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Département</th>
                    <th className="px-6 py-4 w-1/4">Taux de Remplissage</th>
                    <th className="px-6 py-4 text-center">Capacité</th>
                    <th className="px-6 py-4 text-center">Réservé</th>
                    <th className="px-6 py-4 text-right">Revenu Est.</th>
                    <th className="px-6 py-4 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventory.map((item) => (
                    <tr key={item.departmentCode} className="hover:bg-slate-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-xs">
                            {item.departmentCode}
                          </div>
                          <span className="font-bold text-slate-900">{item.departmentName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex justify-between text-xs font-bold text-slate-600">
                            <span>{item.fillRate}%</span>
                          </div>
                          <FillRateBar percentage={item.fillRate} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center text-slate-500 font-medium">
                        {item.capacity}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="font-bold text-slate-900">{item.booked}</span>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-700">
                        {item.revenue} €
                      </td>
                      <td className="px-6 py-4 text-right">
                        {item.fillRate >= 100 ? (
                          <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">Complet</span>
                        ) : item.fillRate > 80 ? (
                          <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs font-bold">Critique</span>
                        ) : (
                          <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Ouvert</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Fill Rate Dashboard Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-indigo-500" />
                  Taux de Remplissage par Département
                </h3>
                <p className="text-sm text-slate-500 mt-1">Annonces clients (BLEU) + Affiliations admin (VERT)</p>
              </div>
              <button
                onClick={() => apiService.admin.fillRate().then(setFillRateData)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <Shuffle className="w-3 h-3" />
                Rafraîchir
              </button>
            </div>
            <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Département</th>
                    <th className="px-4 py-3 text-center">Clients</th>
                    <th className="px-4 py-3 text-center">Affiliations</th>
                    <th className="px-4 py-3 text-center">Total</th>
                    <th className="px-4 py-4 w-1/4">Taux de Remplissage</th>
                    <th className="px-4 py-3 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fillRateData.map((item) => (
                    <tr key={item.department} className="hover:bg-slate-50/50 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-slate-600 text-xs">
                            {item.department}
                          </div>
                          <span className="font-bold text-slate-900 text-xs">{item.departmentName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2 py-1 rounded inline-block">
                          {item.clientAds}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-1 rounded inline-block">
                          {item.affiliateOffers}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900">
                        {item.totalAvailable} / {item.maxSlots}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <div className="flex justify-between text-xs font-bold text-slate-600">
                            <span>{item.fillRate}%</span>
                          </div>
                          <FillRateBar percentage={item.fillRate} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {item.status === 'FULL' ? (
                          <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">Complet</span>
                        ) : item.status === 'WARNING' ? (
                          <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs font-bold">Critique</span>
                        ) : (
                          <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Disponible</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- NEWSLETTERS TAB --- */}
      {activeTab === 'newsletters' && (
        <div className="animate-fade-in space-y-8">
          {/* SECTION: CONFIG & SCHEDULE */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-900">{t('admin.news.schedule')}</h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">Pays</th>
                  <th className="px-6 py-4">Fréquence</th>
                  <th className="px-6 py-4">Jour</th>
                  <th className="px-6 py-4">Heure</th>
                  <th className="px-6 py-4">Zone</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {newsletterConfigs.map((config, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-slate-400" />
                      {config.country}
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-indigo-50 text-primary px-2 py-1 rounded text-xs font-bold uppercase">{config.frequency}</span>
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
                      <button className="text-indigo-600 font-bold hover:underline text-xs">Modifier</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* SECTION: TEMPLATES DYNAMIQUES */}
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
                          className={`text-[11px] font-bold uppercase px-2 py-1 rounded-full ${template.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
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
                          className={`flex-1 px-3 py-1.5 text-xs font-bold rounded-lg text-white ${template.isActive ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'}`}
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

          {/* SECTION: SMART GENERATOR & AFFILIATION */}
          <div className="grid lg:grid-cols-2 gap-8">

            {/* LEFT: AFFILIATE MANAGER */}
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
                {affiliates.map(aff => (
                  <div key={aff.id} className="p-4 hover:bg-slate-50/50">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-slate-900 text-sm">{aff.title}</h4>
                      <div className="flex items-center gap-1">
                        <button onClick={() => setViewAffiliate(aff)} className="text-slate-400 hover:text-blue-600 p-1" title="Voir les détails"><Eye className="w-4 h-4" /></button>
                        <button onClick={() => handleEditAffiliate(aff)} className="text-slate-400 hover:text-indigo-600 p-1" title="Modifier"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleToggleAffiliateStatus(aff)} className={`${aff.active ? 'text-green-500 hover:text-green-700' : 'text-red-400 hover:text-red-600'} p-1`} title={aff.active ? 'Désactiver' : 'Activer'}>
                          {aff.active ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                        </button>
                        <button onClick={() => handleDeleteAffiliate(aff.id)} className="text-slate-400 hover:text-red-500 p-1" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">{aff.body}</p>
                    <div className="flex items-center gap-2">
                      <span className="bg-green-100 text-green-700 text-[10px] font-bold px-1.5 py-0.5 rounded">Prio: {aff.priority}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${aff.rotationEnabled === false ? 'bg-slate-100 text-slate-600' : 'bg-indigo-100 text-indigo-700'}`}>
                        {aff.rotationEnabled === false ? 'Fixe' : 'Rotation'}
                      </span>
                      {aff.countries.map(c => (
                        <span key={c} className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded border border-slate-200">{c}</span>
                      ))}
                      {(aff.departments && aff.departments.length > 0 ? aff.departments : ['All']).map(d => (
                        <span key={`${aff.id}-${d}`} className="bg-blue-50 text-blue-700 text-[10px] px-1.5 py-0.5 rounded border border-blue-100">{d}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: LIVE PREVIEW & GENERATOR */}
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
        </div>
      )}

      {/* --- OFFERS TAB --- */}
      {activeTab === 'offers' && (
        <div className="space-y-8 animate-fade-in">
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Packs</h2>
                  <p className="text-sm text-slate-500">Gestion des offres de credits.</p>
                </div>
                {editingPack && <span className="text-xs font-bold text-amber-600">Edition en cours</span>}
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
                    placeholder="Credits"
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
                  placeholder="Features (separees par des virgules)"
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
                    {editingPack ? 'Mettre a jour' : 'Ajouter le pack'}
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
                        {pack.credits} credits • {pack.price} EUR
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

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-xl font-bold text-slate-900">Codes promo</h2>
                <p className="text-sm text-slate-500">Creer et gerer les promotions.</p>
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
                    <option value={PromoType.CREDIT_BONUS}>Bonus credits</option>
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
                    Reinitialiser
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {promos.length > 0 ? promos.map(promo => (
                  <div key={promo.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{promo.code}</p>
                      <p className="text-xs text-slate-500">
                        {promo.type} • {promo.value}{promo.type === PromoType.PERCENT ? '%' : ''}
                      </p>
                      <p className="text-xs text-slate-400">
                        {promo.currentUses}/{promo.maxUses ?? 'illimite'} utilisations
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
      )}

      {/* --- MODERATION TAB --- */}
      {activeTab === 'moderation' && <AdminModeration />}

      {/* --- USERS TAB --- */}
      {activeTab === 'users' && (
        <div className="space-y-8 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-xl font-bold text-slate-900">Gestion des utilisateurs</h2>
              <p className="text-sm text-slate-500">Credits et statuts des comptes.</p>
            </div>
            <div className="p-6 border-b border-slate-100 space-y-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="search"
                  placeholder="Rechercher par nom, email ou entreprise..."
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:border-slate-400 focus:ring-0"
                />
              </div>
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:gap-6">
                <div className="flex-1 space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Utilisateur à gérer</label>
                  <select
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                    value={selectedUser?.id || ''}
                    onChange={(e) => {
                      const user = users.find(u => u.id === e.target.value) || null;
                      handleSelectUser(user);
                    }}
                  >
                    <option value="">Selectionner un utilisateur</option>
                    {selectUsers.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} • {user.email}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-full md:w-32 space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Crédits</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(Math.max(1, Number(e.target.value)))}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleAddCredits}
                    disabled={!selectedUser || userActionLoading}
                    className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 disabled:opacity-60"
                  >
                    Ajouter crédits
                  </button>
                  <button
                    onClick={() => handleStartEditing(selectedUser)}
                    disabled={!selectedUser || userActionLoading}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:border-slate-400 hover:text-slate-900 disabled:opacity-60"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => selectedUser && handleBanUser(selectedUser)}
                    disabled={!selectedUser || userActionLoading}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-60"
                  >
                    {selectedUser?.status === 'BANNED' ? 'Réactiver' : 'Bannir'}
                  </button>
                </div>
              </div>
              {selectedUser && (
                <div className="text-sm text-slate-500">
                  {selectedUser.companyName && (
                    <div className="font-semibold text-slate-900">{selectedUser.companyName}</div>
                  )}
                  <div className="flex flex-wrap gap-2 text-xs uppercase tracking-wide text-slate-400">
                    <span>{selectedUser.email}</span>
                    <span>{t(`role.${selectedUser.role.toLowerCase()}`)}</span>
                  </div>
                </div>
              )}
              {editingUser && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">Modifier {editingUser.name}</h3>
                      <p className="text-xs text-slate-500">Mettez à jour le profil et les coordonnées.</p>
                    </div>
                    <button
                      onClick={handleCancelEditing}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Fermer
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Nom</label>
                      <input
                        value={editForm.name}
                        onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email</label>
                      <input
                        value={editForm.email}
                        onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Rôle</label>
                      <select
                        value={editForm.role}
                        onChange={(e) => setEditForm(prev => ({ ...prev, role: e.target.value as UserRole }))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                      >
                        {USER_ROLE_OPTIONS.map(role => (
                          <option key={role} value={role}>{t(`role.${role.toLowerCase()}`)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Entreprise</label>
                      <input
                        value={editForm.companyName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, companyName: e.target.value }))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Adresse</label>
                      <input
                        value={editForm.address}
                        onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">SIRET</label>
                      <input
                        value={editForm.siret}
                        onChange={(e) => setEditForm(prev => ({ ...prev, siret: e.target.value }))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Numéro de TVA</label>
                      <input
                        value={editForm.vatNumber}
                        onChange={(e) => setEditForm(prev => ({ ...prev, vatNumber: e.target.value }))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-3">
                    <button
                      onClick={handleCancelEditing}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-600 hover:border-slate-400 hover:text-slate-800"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleSaveUser}
                      disabled={userActionLoading}
                      className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
                    >
                      Enregistrer les modifications
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Utilisateur</th>
                    <th className="px-6 py-4">Role</th>
                    <th className="px-6 py-4 text-center">Credits</th>
                    <th className="px-6 py-4 text-center">Statut</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-6 text-center text-sm text-slate-500">
                        Aucun utilisateur ne correspond à votre recherche.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map(user => {
                      const isSelected = selectedUser?.id === user.id;
                      return (
                        <tr key={user.id} className={`hover:bg-slate-50 transition ${isSelected ? 'bg-slate-100/50' : ''}`}>
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{user.name}</div>
                            <div className="text-xs text-slate-500">{user.email}</div>
                          </td>
                          <td className="px-6 py-4 text-slate-600">{t(`role.${user.role.toLowerCase()}`)}</td>
                          <td className="px-6 py-4 text-center font-bold text-slate-900">{user.credits}</td>
                          <td className="px-6 py-4 text-center">
                            <StatusBadge status={user.status || 'ACTIVE'} />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleStartEditing(user)}
                                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                              >
                                Modifier
                              </button>
                              <button
                                onClick={() => handleBanUser(user)}
                                disabled={userActionLoading}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${user.status === 'BANNED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                              >
                                {user.status === 'BANNED' ? 'Reactiver' : 'Bannir'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- FINANCE TAB --- */}
      {activeTab === 'finance' && (
        <div className="space-y-8 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-xl font-bold text-slate-900">Transactions</h2>
              <p className="text-sm text-slate-500">Suivi des ventes et remboursements.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Client</th>
                    <th className="px-6 py-4">Pack</th>
                    <th className="px-6 py-4 text-center">Montant</th>
                    <th className="px-6 py-4 text-center">Statut</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">{tx.userEmail}</div>
                        <div className="text-xs text-slate-500">{tx.date}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{tx.packName}</td>
                      <td className="px-6 py-4 text-center font-bold text-slate-900">{tx.amount} EUR</td>
                      <td className="px-6 py-4 text-center">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        {tx.status === 'COMPLETED' ? (
                          <button
                            onClick={() => handleRefundTransaction(tx.id)}
                            disabled={actionLoading}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:opacity-70"
                          >
                            Rembourser
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onImport={handleCsvImport}
        onDownloadTemplate={downloadCsvTemplate}
        importing={csvImporting}
        importResult={csvImportResult}
      />

      {templateModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={closeTemplateModal}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">Templates dynamiques</p>
                <h3 className="text-2xl font-bold text-slate-900">{editingTemplate ? 'Modifier le template' : 'Créer un template'}</h3>
              </div>
              <button
                onClick={closeTemplateModal}
                className="p-2 rounded-full hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Nom</label>
              <input
                value={templateForm.name}
                onChange={(event) => setTemplateForm((prev) => ({ ...prev, name: event.target.value }))}
                className="sm:col-span-2 px-4 py-3 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Newsletter France - Version Janvier"
              />
              <label className="text-xs font-bold text-slate-500 uppercase">Slug</label>
              <input
                value={templateForm.slug}
                onChange={(event) => setTemplateForm((prev) => ({ ...prev, slug: event.target.value }))}
                className="sm:col-span-2 px-4 py-3 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="newsletter-france"
              />
              <label className="text-xs font-bold text-slate-500 uppercase">Description</label>
              <input
                value={templateForm.description}
                onChange={(event) => setTemplateForm((prev) => ({ ...prev, description: event.target.value }))}
                className="sm:col-span-2 px-4 py-3 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Entête officiel du département France"
              />
            </div>

            <div className="space-y-2">
              <TemplateEditor
                value={templateForm.html}
                onChange={(newValue) => setTemplateForm((prev) => ({ ...prev, html: newValue }))}
                label="Contenu HTML du template"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Texte brut (optionnel)</label>
              <textarea
                value={templateForm.text}
                onChange={(event) => setTemplateForm((prev) => ({ ...prev, text: event.target.value }))}
                rows={3}
                className="w-full px-4 py-3 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                placeholder="Texte alternatif pour les clients simples"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Variables JSON</label>
              <textarea
                value={templateForm.variables}
                onChange={(event) => setTemplateForm((prev) => ({ ...prev, variables: event.target.value }))}
                rows={3}
                className="w-full px-4 py-3 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                placeholder='{"title":"Newsletter France","items":[]}'
              />
              <p className="text-xs text-slate-400">Les variables disponibles sont remplies automatiquement (items, job, subscriberId...).</p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={closeTemplateModal}
                className="px-4 py-2 rounded-2xl text-sm font-bold border border-slate-200 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmitTemplate}
                disabled={templateActionLoading}
                className="px-4 py-2 rounded-2xl text-sm font-bold bg-slate-900 text-white flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {templateActionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : editingTemplate ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Affiliate Modal */}
      {viewAffiliate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setViewAffiliate(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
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
              <button
                onClick={() => setViewAffiliate(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Status */}
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${viewAffiliate.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {viewAffiliate.active ? '✓ Active' : '✗ Inactive'}
                </span>
                <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded">
                  Priorité: {viewAffiliate.priority}
                </span>
                {viewAffiliate.rotationEnabled ? (
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-1 rounded">
                    Rotation activée
                  </span>
                ) : (
                  <span className="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-1 rounded">
                    Fixe
                  </span>
                )}
              </div>

              {/* Title & Body */}
              <div className="space-y-3">
                <div>
                  <h4 className="font-extrabold text-xl text-slate-900">{viewAffiliate.title}</h4>
                </div>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{viewAffiliate.body}</p>
                </div>
              </div>

              {/* CTA & URL */}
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

              {/* Image */}
              {viewAffiliate.imageUrl && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-2">Image</p>
                  <img src={viewAffiliate.imageUrl} alt={viewAffiliate.title} className="rounded-lg max-h-48 object-contain" />
                </div>
              )}

              {/* Countries & Departments */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-2">Pays</p>
                  <div className="flex flex-wrap gap-1">
                    {viewAffiliate.countries.map((c, idx) => (
                      <span key={idx} className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-xs font-bold text-slate-500 mb-2">Départements</p>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                    {(viewAffiliate.departments || ['All']).map((d, idx) => (
                      <span key={idx} className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-extrabold text-indigo-600">{viewAffiliate.servedCount}</p>
                  <p className="text-xs text-slate-500">Servies</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 text-center">
                  <p className="text-xs font-bold text-slate-500 mb-1">Créée le</p>
                  <p className="text-xs text-slate-700">{new Date(viewAffiliate.createdAt).toLocaleDateString('fr-FR')}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 text-center">
                  <p className="text-xs font-bold text-slate-500 mb-1">Dernière service</p>
                  <p className="text-xs text-slate-700">
                    {viewAffiliate.lastServedAt ? new Date(viewAffiliate.lastServedAt).toLocaleDateString('fr-FR') : 'Jamais'}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
              <button
                onClick={() => setViewAffiliate(null)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50"
              >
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

      {/* --- EMAIL PROVIDERS TAB --- */}
      {activeTab === 'email-providers' && (
        <div className="space-y-8 animate-fade-in">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Providers d'envoi d'emails</h2>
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
      )}
    </div>
  );
};

export default Admin;
