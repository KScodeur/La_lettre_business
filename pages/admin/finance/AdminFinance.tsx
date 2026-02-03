import React, { useEffect, useState } from 'react';
import { apiService } from '../../../services/apiService';
import { StatusBadge } from '../../components/StatusBadge';
import { CreditCard, AlertCircle } from 'lucide-react';

export const AdminFinance = () => {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const data = await apiService.admin.listTransactions();
        setTransactions(data);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  const handleRefund = async (txId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir rembourser cette transaction ?')) return;

    try {
      await apiService.admin.refundTransaction(txId);
      // Refresh transactions
      const updated = await apiService.admin.listTransactions();
      setTransactions(updated);
    } catch (error) {
      console.error('Error refunding transaction:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  const totalRevenue = transactions
    .filter((tx) => tx.status === 'COMPLETED')
    .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

  const refundableTransactions = transactions.filter((tx) => tx.status === 'COMPLETED');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Finance & Transactions</h2>
          <p className="text-slate-500">Gestion des paiements et remboursements</p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Revenu total</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-1">
                {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(totalRevenue)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50">
              <CreditCard className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Transactions</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-1">{transactions.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-50">
              <CreditCard className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Remboursables</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-1">{refundableTransactions.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50">
              <AlertCircle className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-lg">Toutes les transactions</h3>
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Utilisateur</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Pack</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Montant</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 transition">
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-mono">{tx.id.slice(0, 8)}...</td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-900">{tx.userEmail}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-600">{tx.packName}</td>
                  <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">{tx.amount} €</td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-600">{tx.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={tx.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {tx.status === 'COMPLETED' && (
                      <button
                        onClick={() => handleRefund(tx.id)}
                        className="text-amber-600 hover:text-amber-800 text-sm font-medium"
                      >
                        Rembourser
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
