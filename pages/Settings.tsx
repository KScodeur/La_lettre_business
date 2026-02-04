
import React, { useState, useEffect } from 'react';
import { User, Transaction } from '../types';
import { apiService } from '../services/apiService';
import { toastError } from '../utils/toast';
import { Save, User as UserIcon, Building, CreditCard, Loader2, Lock, Bell, Camera, Mail, AlertCircle, CheckCircle, Download, FileText } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface SettingsProps {
  user: User;
  onUpdateUser: (user: User) => void;
  initialTab?: 'profile' | 'billing' | 'security' | 'notifications';
}

type TabType = 'profile' | 'billing' | 'security' | 'notifications';

const Settings: React.FC<SettingsProps> = ({ user, onUpdateUser, initialTab = 'profile' }) => {
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const { t } = useLanguage();
  
  // Transactions State for Billing History
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTrans, setLoadingTrans] = useState(false);
  const [billingNote, setBillingNote] = useState('');

  useEffect(() => {
      if(initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
      if (activeTab === 'billing') {
          const loadTransactions = async () => {
            setLoadingTrans(true);
            setBillingNote('');
            try {
              const data = await apiService.users.transactions();
              const mapped = data.map((tx: any) => ({
                id: tx.id,
                userEmail: user.email,
                amount: tx.amount,
                credits: tx.credits,
                date: new Date(tx.date).toLocaleDateString('fr-FR'),
                status: tx.status,
                packName: tx.packName
              }));
              setTransactions(mapped);
              if (mapped.length === 0) {
                setBillingNote(t('settings.billing.no_invoices'));
              }
            } catch (error) {
              setBillingNote(t('settings.billing.load_error'));
            } finally {
              setLoadingTrans(false);
            }
          };
          loadTransactions();
      }
  }, [activeTab, user.email]);
  
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    companyName: user.companyName || '',
    vatNumber: user.vatNumber || '',
    siret: user.siret || '',
    address: user.address || '',
    password: '',
    newPassword: '',
    notifications: {
        campaigns: true,
        newsletter: false,
        offers: true
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulating updates
    const updatedUser = await apiService.users.updateMe({
        name: formData.name,
        companyName: formData.companyName,
        vatNumber: formData.vatNumber,
        siret: formData.siret,
        address: formData.address
    });
    onUpdateUser(updatedUser);
    setLoading(false);
    setSuccessMsg(t('settings.profile.save_success'));
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const downloadInvoice = async (txId: string) => {
      try {
        const blob = await apiService.users.downloadInvoice(txId);
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `invoice-${txId}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } catch {
        toastError(t('settings.billing.download_error'));
      }
  };

  const TabButton = ({ id, label, icon: Icon }: { id: TabType, label: string, icon: any }) => (
    <button
        type="button"
        onClick={() => setActiveTab(id)}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all text-left ${
            activeTab === id 
            ? 'bg-slate-900 text-white shadow-lg' 
            : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
    >
        <span className="flex-shrink-0 flex items-center justify-center rounded-full">
            <Icon className={`w-6 h-6 ${activeTab === id ? 'text-white' : 'text-slate-400'}`} />
        </span>
        <span className="flex-1 overflow-hidden whitespace-nowrap text-ellipsis">{label}</span>
    </button>
  );

  return (
    <div className="max-w-5xl mx-auto py-6">
      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-slate-900">{t('nav.settings')}</h1>
        <p className="text-slate-500 mt-1">{t('settings.subtitle')}</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Navigation Sidebar */}
        <div className="space-y-2">
            <TabButton id="profile" label={t('settings.tabs.profile')} icon={UserIcon} />
            <TabButton id="billing" label={t('settings.tabs.billing')} icon={Building} />
            <TabButton id="security" label={t('settings.tabs.security')} icon={Lock} />
            <TabButton id="notifications" label={t('settings.tabs.notifications')} icon={Bell} />
        </div>

        {/* Form Area */}
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
             
             {/* Success Toast inside Form */}
             {successMsg && (
                 <div className="absolute top-4 right-4 bg-green-100 text-green-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 animate-fade-in-down z-20">
                     <CheckCircle className="w-4 h-4" />
                     {successMsg}
                 </div>
             )}

             {/* --- TAB: PROFILE --- */}
             {activeTab === 'profile' && (
                 <div className="p-8">
                     <div className="mb-8 flex items-start gap-6">
                         <div className="relative group cursor-pointer">
                            <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center text-primary font-bold text-3xl border-4 border-white shadow-lg">
                                {user.avatarInitials}
                            </div>
                         <div className="absolute bottom-0 right-0 p-2 bg-slate-900 rounded-full text-white border-2 border-white hover:bg-primary transition">
                                <Camera className="w-4 h-4" />
                            </div>
                         </div>
                         <div>
                             <h3 className="text-lg font-bold text-slate-900">{t('settings.profile.photo_title')}</h3>
                             <p className="text-sm text-slate-500 mb-3">{t('settings.profile.photo_help')}</p>
                             <button type="button" className="text-sm font-bold text-indigo-600 hover:text-indigo-800">{t('settings.profile.photo_action')}</button>
                         </div>
                     </div>

                     <div className="grid gap-6 max-w-lg">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.profile.name')}</label>
                            <input 
                                type="text" 
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.profile.email')}</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                                <input 
                                    type="email" 
                                    className="w-full pl-10 p-3 bg-slate-100 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition text-slate-500 cursor-not-allowed"
                                    value={formData.email}
                                    disabled
                                />
                            </div>
                            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> {t('settings.profile.email_help')}</p>
                        </div>
                     </div>
                 </div>
             )}

             {/* --- TAB: BILLING --- */}
             {activeTab === 'billing' && (
                 <div className="divide-y divide-slate-100">
                     <div className="p-8">
                         <div className="flex items-center gap-3 mb-6 pb-6 border-b border-slate-100">
                            <div className="p-2 bg-indigo-50 rounded-lg text-primary"><Building className="w-6 h-6" /></div>
                            <div>
                                <h3 className="font-bold text-lg text-slate-900">{t('settings.billing.legal')}</h3>
                                <p className="text-sm text-slate-500">{t('settings.billing.legal_desc')}</p>
                            </div>
                         </div>

                         <div className="grid gap-6 max-w-xl">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.billing.company')}</label>
                                <input 
                                    type="text" 
                                    placeholder={t('settings.billing.company_placeholder')}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                                    value={formData.companyName}
                                    onChange={(e) => setFormData({...formData, companyName: e.target.value})}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.billing.vat')}</label>
                                    <input 
                                        type="text" 
                                        placeholder={t('settings.billing.vat_placeholder')}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                                        value={formData.vatNumber}
                                        onChange={(e) => setFormData({...formData, vatNumber: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.billing.siret')}</label>
                                    <input
                                        type="text"
                                        placeholder={t('settings.billing.siret_placeholder')}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                                        value={formData.siret}
                                        onChange={(e) => setFormData({...formData, siret: e.target.value})}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.billing.address')}</label>
                                <textarea 
                                    rows={3}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition resize-none"
                                    value={formData.address}
                                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                                />
                            </div>
                         </div>

                         <div className="mt-8 pt-8 border-t border-slate-100">
                             <div className="flex justify-between items-center mb-4">
                                 <h4 className="font-bold text-slate-900">{t('settings.billing.method')}</h4>
                                 <button type="button" className="text-sm font-bold text-indigo-600 hover:text-indigo-800">{t('settings.billing.update_method')}</button>
                             </div>
                             <div className="flex items-center gap-4 p-4 border border-slate-200 rounded-xl bg-slate-50">
                                 <div className="w-10 h-6 bg-slate-800 rounded flex items-center justify-center text-white text-[10px] font-bold">VISA</div>
                                 <div className="flex-1">
                                     <p className="text-sm font-bold text-slate-900">•••• •••• •••• 4242</p>
                                     <p className="text-xs text-slate-500">{t('settings.billing.card_expires')}</p>
                                 </div>
                                 <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">{t('settings.billing.card_active')}</span>
                             </div>
                         </div>
                     </div>

                     {/* Billing History Section */}
                     <div className="p-8 bg-slate-50/50">
                         <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600"><FileText className="w-6 h-6" /></div>
                            <div>
                                <h3 className="font-bold text-lg text-slate-900">{t('settings.billing.history')}</h3>
                                <p className="text-sm text-slate-500">{t('settings.billing.history_desc')}</p>
                            </div>
                        </div>
                        {billingNote && (
                            <div className="mb-4 text-xs text-slate-500 bg-white border border-slate-200 rounded-lg px-3 py-2">
                                {billingNote}
                            </div>
                        )}

                         <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                             {loadingTrans ? (
                                 <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary"/></div>
                             ) : transactions.length > 0 ? (
                                 <table className="w-full text-left text-sm">
                                     <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-100">
                                         <tr>
                                             <th className="px-6 py-4">{t('common.date')}</th>
                                             <th className="px-6 py-4">{t('settings.billing.description')}</th>
                                             <th className="px-6 py-4">{t('common.amount')}</th>
                                             <th className="px-6 py-4">{t('common.status')}</th>
                                             <th className="px-6 py-4 text-right">{t('common.invoice')}</th>
                                         </tr>
                                     </thead>
                                     <tbody className="divide-y divide-slate-100">
                                         {transactions.map(tx => (
                                             <tr key={tx.id} className="hover:bg-slate-50/50">
                                                 <td className="px-6 py-4 text-slate-600">{tx.date}</td>
                                                 <td className="px-6 py-4 font-medium text-slate-900">{tx.packName}</td>
                                                 <td className="px-6 py-4 font-bold text-slate-900">{tx.amount} €</td>
                                                 <td className="px-6 py-4">
                                                     <span className={`px-2 py-1 rounded text-xs font-bold ${tx.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                         {tx.status}
                                                     </span>
                                                 </td>
                                                 <td className="px-6 py-4 text-right">
                                                     <button 
                                                        onClick={() => downloadInvoice(tx.id)}
                                                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-primary bg-slate-100 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition"
                                                     >
                                                         <Download className="w-3 h-3" />
                                                         {t('common.download')}
                                                     </button>
                                                 </td>
                                             </tr>
                                         ))}
                                     </tbody>
                                 </table>
                             ) : (
                                 <div className="p-8 text-center text-slate-500">{t('settings.billing.no_invoices')}</div>
                             )}
                         </div>
                     </div>
                 </div>
             )}

             {/* --- TAB: SECURITY --- */}
             {activeTab === 'security' && (
                 <div className="p-8">
                     <h3 className="font-bold text-lg text-slate-900 mb-6">{t('settings.security.title')}</h3>
                     <div className="grid gap-6 max-w-lg">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.security.current')}</label>
                            <input 
                                type="password" 
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.security.new')}</label>
                            <input 
                                type="password" 
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">{t('settings.security.confirm')}</label>
                            <input 
                                type="password" 
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
                            />
                        </div>
                     </div>
                 </div>
             )}

             {/* --- TAB: NOTIFICATIONS --- */}
             {activeTab === 'notifications' && (
                 <div className="p-8">
                     <h3 className="font-bold text-lg text-slate-900 mb-6">{t('settings.notifications.title')}</h3>
                     <div className="space-y-6 max-w-xl">
                         <div className="flex items-center justify-between">
                             <div>
                                 <h4 className="font-bold text-slate-900">{t('settings.notifications.campaigns_title')}</h4>
                                 <p className="text-sm text-slate-500">{t('settings.notifications.campaigns_desc')}</p>
                             </div>
                             <div className="relative inline-block w-12 h-6 transition duration-200 ease-in-out rounded-full cursor-pointer bg-green-500">
                                 <span className="absolute left-6 inline-block w-6 h-6 bg-white border border-gray-300 rounded-full shadow transform transition-transform duration-200 ease-in-out"></span>
                             </div>
                         </div>
                         <div className="flex items-center justify-between opacity-50">
                             <div>
                                 <h4 className="font-bold text-slate-900">{t('settings.notifications.newsletter_title')}</h4>
                                 <p className="text-sm text-slate-500">{t('settings.notifications.newsletter_desc')}</p>
                             </div>
                             <div className="relative inline-block w-12 h-6 transition duration-200 ease-in-out rounded-full cursor-pointer bg-slate-200">
                                 <span className="absolute left-0 inline-block w-6 h-6 bg-white border border-gray-300 rounded-full shadow transform transition-transform duration-200 ease-in-out"></span>
                             </div>
                         </div>
                         <div className="flex items-center justify-between">
                             <div>
                                 <h4 className="font-bold text-slate-900">{t('settings.notifications.offers_title')}</h4>
                                 <p className="text-sm text-slate-500">{t('settings.notifications.offers_desc')}</p>
                             </div>
                             <div className="relative inline-block w-12 h-6 transition duration-200 ease-in-out rounded-full cursor-pointer bg-green-500">
                                 <span className="absolute left-6 inline-block w-6 h-6 bg-white border border-gray-300 rounded-full shadow transform transition-transform duration-200 ease-in-out"></span>
                             </div>
                         </div>
                     </div>
                 </div>
             )}

             {/* Footer Action */}
             <div className="bg-slate-50 px-8 py-4 border-t border-slate-100 flex justify-end">
               <button 
                type="submit" 
                disabled={loading}
                className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition flex items-center gap-2 shadow-lg shadow-slate-900/10"
               >
                 {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4" />}
                 {t('common.save')}
               </button>
             </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Settings;
