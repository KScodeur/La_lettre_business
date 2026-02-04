
import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Megaphone,
  BarChart2,
  Package,
  FileText,
  Settings,
  LogOut,
  Menu,
  Bell,
  Plus,
  Send,
  ShoppingBag,
  LifeBuoy,
  HelpCircle,
  TrendingUp,
  BarChart3,
  Mail,
  Tag,
  CheckCircle,
  Users,
  DollarSign,
  Zap
} from 'lucide-react';
import { User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageSelector from './LanguageSelector';
import { notificationManager } from '../services/notificationManager';
import { NotificationPanel } from './NotificationPanel';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => Promise<void>;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [flashMsg, setFlashMsg] = useState('');
  const [flashType, setFlashType] = useState<'success' | 'error' | 'info'>('success');
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const isAdminArea = location.pathname.startsWith('/admin');
  const isAdmin = user.role === 'ADMIN';
  const roleLabel = t(`role.${user.role.toLowerCase()}`);

  if (!user) return <>{children}</>;

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  useEffect(() => {
    const msg = sessionStorage.getItem('flash');
    if (!msg) return;
    try {
      const parsed = JSON.parse(msg) as { message?: string; type?: 'success' | 'error' | 'info' };
      if (parsed && parsed.message) {
        setFlashMsg(parsed.message);
        setFlashType(parsed.type || 'success');
      } else {
        setFlashMsg(msg);
        setFlashType('success');
      }
    } catch {
      setFlashMsg(msg);
      setFlashType('success');
    }
    sessionStorage.removeItem('flash');
    const timeout = setTimeout(() => setFlashMsg(''), 5000);
    return () => clearTimeout(timeout);
  }, [location.pathname]);

  useEffect(() => {
    const updateUnreadCount = () => {
      setUnreadCount(notificationManager.getUnreadCount());
    };

    updateUnreadCount();

    window.addEventListener('notifications-updated', updateUnreadCount);
    return () => window.removeEventListener('notifications-updated', updateUnreadCount);
  }, []);

  const NavItem = ({
    path,
    icon: Icon,
    label,
    badge,
    state,
  }: {
    path: string;
    icon: any;
    label: string;
    badge?: string;
    state?: Record<string, unknown>;
  }) => (
    <button
        onClick={() => { navigate(path, state ? { state } : undefined); setIsSidebarOpen(false); }}
        className={`w-full flex items-center px-4 py-2.5 rounded-xl font-medium transition-colors mb-1 ${
            isActive(path)
            ? 'bg-indigo-50 text-primary'
            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
        }`}
    >
            <div className="flex items-center gap-3 flex-1 min-w-0">
                <Icon className={`w-4 h-4 ${isActive(path) ? 'text-primary' : 'text-slate-400'}`} />
                <span className="text-sm truncate">{label}</span>
            </div>
        {badge && (
             <span className="bg-red-100 text-red-600 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ml-2">
                {badge}
            </span>
        )}
    </button>
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
        <div className="h-20 flex items-center px-8 border-b border-slate-100 flex-shrink-0">
            <div className="flex items-center gap-2 font-extrabold text-xl text-slate-900 cursor-pointer" onClick={() => navigate('/dashboard')}>
              <Send className="text-primary w-6 h-6" />
              <span>{t('app.name')}</span>
            </div>
        </div>

        <nav className="p-4 flex-1 overflow-y-auto">
            
            {!isAdminArea && (
              <>
                {/* --- ESPACE CLIENT --- */}
                <div className="mb-2 px-4 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Espace Client
                </div>
                
                <NavItem path="/dashboard" icon={LayoutDashboard} label={t('nav.dashboard')} />
                <NavItem path="/ads" icon={Megaphone} label={t('nav.ads')} />
                <NavItem path="/stats" icon={BarChart2} label={t('nav.stats')} />
                <NavItem
                  path="/pricing"
                  icon={Package}
                  label={t('nav.packs')}
                  badge={`${user.credits} ${t('common.remaining')}`}
                  state={{ returnTo: `${location.pathname}${location.search}` }}
                />
                <NavItem path="/billing" icon={FileText} label={t('nav.billing')} />
                <NavItem path="/settings" icon={Settings} label={t('nav.settings')} />
              </>
            )}

            {/* --- ADMINISTRATION (Only for ADMIN) --- */}
            {user.role === 'ADMIN' && (
                <div className="mt-8 pt-6 border-t border-slate-100 animate-fade-in">
                    <div className="mb-2 px-4 text-xs font-bold text-purple-600 uppercase tracking-wider flex items-center gap-2">
                        Administration
                    </div>
                    
                    <NavItem path="/admin/overview" icon={TrendingUp} label={t('admin.tab.overview')} />
                    <NavItem path="/admin/inventory" icon={BarChart3} label={t('admin.tab.inventory')} />
                    <NavItem path="/admin/newsletters" icon={Mail} label={t('admin.tab.newsletters')} />
                    <NavItem path="/admin/email-providers" icon={Zap} label={t('admin.tab.emailProviders')} />
                    <NavItem path="/admin/offers" icon={Tag} label={t('admin.tab.offers')} />
                    <NavItem path="/admin/moderation" icon={CheckCircle} label={t('admin.tab.moderation')} />
                    <NavItem path="/admin/users" icon={Users} label={t('admin.tab.users')} />
                    <NavItem path="/admin/finance" icon={DollarSign} label={t('admin.tab.finance')} />
                </div>
            )}
        </nav>

        <div className="p-4 flex-shrink-0 bg-white border-t border-slate-100">
            {/* Help Card */}
            <div className="bg-indigo-50 rounded-2xl p-4 mb-4">
                <div className="flex items-center gap-3 mb-2">
                    <div className="bg-blue-100 p-1.5 rounded-full text-blue-600">
                        <HelpCircle className="w-4 h-4" />
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm">{t('nav.help_title')}</h4>
                </div>
                <button className="w-full bg-white text-slate-700 text-xs font-bold py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition shadow-sm flex items-center justify-center gap-2">
                    <LifeBuoy className="w-3 h-3" />
                    {t('nav.help_btn')}
                </button>
            </div>

            {/* User Profile Footer */}
            <div 
                className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition"
                onClick={() => navigate('/settings')}
            >
                <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-sm">
                {user.avatarInitials}
                </div>
                <div className="overflow-hidden flex-1">
                <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{roleLabel}</p>
                </div>
                <button onClick={async (e) => { e.stopPropagation(); await onLogout(); navigate('/login'); }} className="text-slate-400 hover:text-red-500 p-1" title={t('nav.logout')}>
                    <LogOut className="w-4 h-4" />
                </button>
            </div>
        </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col justify-between z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}
      
      {/* Mobile Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-white z-50 transform transition-transform duration-300 md:hidden ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
         <div className="h-full flex flex-col relative">
            <div className="absolute top-4 right-4 md:hidden">
                <button onClick={() => setIsSidebarOpen(false)}><LogOut className="w-5 h-5 rotate-180 text-slate-400" /></button>
            </div>
            <SidebarContent />
         </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-200 px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
             <button onClick={() => setIsSidebarOpen(true)} className="md:hidden text-slate-500">
               <Menu className="w-6 h-6" />
             </button>
             <h1 className="text-xl font-bold text-slate-900 hidden md:block capitalize">
               {location.pathname.includes('/admin/') 
                  ? `${t('nav.admin')} / ${t(`admin.tab.${location.pathname.split('/').pop()}`)}` 
                  : location.pathname === '/dashboard' ? t('nav.dashboard') : 
                    location.pathname === '/admin' ? t('nav.admin') :
                    location.pathname === '/create' ? t('nav.create_ad') :
                    location.pathname === '/pricing' ? t('nav.packs') :
                    location.pathname === '/billing' ? t('nav.billing') :
                    location.pathname === '/settings' ? t('nav.settings') :
                    location.pathname === '/stats' ? t('nav.stats') :
                    location.pathname === '/ads' ? t('nav.ads') :
                    location.pathname.replace('/', '')}
             </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <LanguageSelector />
            
            {!isAdmin && (
              <div className="hidden md:flex items-center px-3 py-1 bg-indigo-50 text-primary rounded-full text-xs font-bold">
                {user.credits} {t('common.credits')}
              </div>
            )}
            
            <button
              onClick={() => setNotifPanelOpen(!notifPanelOpen)}
              className="relative p-2 text-slate-500 hover:text-primary transition"
            >
              <Bell className="w-6 h-6" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {!isAdmin && (
              <button 
                onClick={() => navigate('/pricing', { state: { returnTo: `${location.pathname}${location.search}` } })}
                className="hidden sm:flex bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded-lg font-semibold transition items-center gap-2 text-sm"
              >
                <ShoppingBag className="w-4 h-4 text-slate-500" /> 
                <span>{t('nav.buy_pack')}</span>
              </button>
            )}

            {!isAdmin && (
              <button 
                onClick={() => navigate('/create')}
                className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg font-semibold shadow-lg shadow-indigo-500/20 transition flex items-center gap-2 text-sm"
              >
                <Plus className="w-4 h-4" /> 
                <span className="hidden sm:inline">{t('nav.create_ad')}</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-6">
          <div className="max-w-7xl mx-auto">
            {flashMsg && (
              <div
                className={`mb-6 rounded-xl px-4 py-3 font-semibold border ${
                  flashType === 'error'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : flashType === 'info'
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-green-50 border-green-200 text-green-700'
                }`}
              >
                {flashMsg}
              </div>
            )}
            {children}
          </div>
        </div>

        <NotificationPanel
          isOpen={notifPanelOpen}
          onClose={() => setNotifPanelOpen(false)}
        />
      </main>
    </div>
  );
};

export default Layout;
