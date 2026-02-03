import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Shield,
  Map,
  Mail,
  Briefcase,
  Gavel,
  Users,
  CreditCard,
  Globe,
  LayoutGrid,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { AdminOverview } from './admin/overview/AdminOverview';
import { AdminInventory } from './admin/inventory/AdminInventory';
import { AdminNewsletters } from './admin/newsletters/AdminNewsletters';
import { AdminEmailProviders } from './admin/email-providers/AdminEmailProviders';
import { AdminOffers } from './admin/offers/AdminOffers';
import { AdminModeration } from './admin/moderation/AdminModeration';
import { AdminUsers } from './admin/users/AdminUsers';
import { AdminFinance } from './admin/finance/AdminFinance';

const TABS = [
  { id: 'overview', label: 'Vue d\'ensemble', icon: LayoutGrid },
  { id: 'inventory', label: 'Inventaire', icon: Map },
  { id: 'newsletters', label: 'Newsletters', icon: Mail },
  { id: 'email-providers', label: 'Email Providers', icon: Globe },
  { id: 'offers', label: 'Offres & Affiliation', icon: Briefcase },
  { id: 'moderation', label: 'Modération', icon: Gavel },
  { id: 'users', label: 'Utilisateurs', icon: Users },
  { id: 'finance', label: 'Finance', icon: CreditCard },
] as const;

const Admin = () => {
  const { tab } = useParams<{ tab: string }>();
  const { t } = useLanguage();
  const activeTab = (tab || 'overview') as typeof TABS[number]['id'];

  const renderTab = () => {
    switch (activeTab) {
      case 'overview':
        return <AdminOverview />;
      case 'inventory':
        return <AdminInventory />;
      case 'newsletters':
        return <AdminNewsletters />;
      case 'email-providers':
        return <AdminEmailProviders />;
      case 'offers':
        return <AdminOffers />;
      case 'moderation':
        return <AdminModeration />;
      case 'users':
        return <AdminUsers />;
      case 'finance':
        return <AdminFinance />;
      default:
        return <AdminOverview />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-slate-900 text-white rounded-xl shadow-lg shadow-slate-900/20">
                <Shield className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  Administration
                </h1>
                <p className="text-slate-500 font-medium">Global Supervision & Monitoring</p>
              </div>
            </div>
          </div>

          {/* Tabs Navigation */}
          <div className="mt-6 overflow-x-auto">
            <nav className="flex gap-2 min-w-max">
              {TABS.map((tabInfo) => {
                const Icon = tabInfo.icon;
                const isActive = activeTab === tabInfo.id;
                return (
                  <button
                    key={tabInfo.id}
                    onClick={() => window.location.href = `/admin/${tabInfo.id}`}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tabInfo.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderTab()}
      </div>
    </div>
  );
};

export default Admin;
