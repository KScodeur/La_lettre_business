import React, { useEffect, useState } from 'react';
import { apiService } from '../../../services/apiService';
import { KPICard } from '../../components/KPICard';
import { FillRateBar } from '../../components/FillRateBar';
import { MapPin, TrendingUp, Calendar } from 'lucide-react';

export const AdminInventory = () => {
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<any[]>([]);
  const [period, setPeriod] = useState<'next_week' | 'next_month'>('next_week');

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const data = await apiService.admin.inventory(period);
        setInventory(data);
      } catch (error) {
        console.error('Error fetching inventory:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchInventory();
  }, [period]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  const totalCap = inventory.reduce((acc, curr) => acc + curr.capacity, 0);
  const totalBooked = inventory.reduce((acc, curr) => acc + curr.booked, 0);
  const avgFillRate = totalCap > 0 ? Math.round((totalBooked / totalCap) * 100) : 0;
  const totalRevenue = inventory.reduce((acc, curr) => acc + curr.revenue, 0);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Controls */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-indigo-500" />
          Inventaire & Disponibilités
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-slate-500">Période :</span>
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setPeriod('next_week')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${
                period === 'next_week' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Semaine pro.
            </button>
            <button
              onClick={() => setPeriod('next_month')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${
                period === 'next_month' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Mois pro.
            </button>
          </div>
        </div>
      </div>

      {/* KPIs Global */}
      <div className="grid md:grid-cols-3 gap-6">
        <KPICard
          icon={MapPin}
          label="Places totales"
          value={totalCap}
          colorClass="text-slate-600"
          bgClass="bg-slate-100"
        />
        <KPICard
          icon={Calendar}
          label="Places réservées"
          value={totalBooked}
          colorClass="text-indigo-600"
          bgClass="bg-indigo-50"
        />
        <KPICard
          icon={TrendingUp}
          label="Taux de remplissage moyen"
          value={`${avgFillRate}%`}
          colorClass="text-emerald-600"
          bgClass="bg-emerald-50"
        />
      </div>

      {/* Inventory by Department */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-lg">Inventaire par département</h3>
          <p className="text-sm text-slate-500">Disponibilités et taux de remplissage</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Département</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Capacité</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Réservé</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Disponible</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Taux remplissage</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Revenu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.map((item) => {
                const available = item.capacity - item.booked;
                const fillRate = Math.round((item.booked / item.capacity) * 100);
                return (
                  <tr key={item.departmentCode} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{item.departmentName}</div>
                      <div className="text-xs text-slate-500">{item.departmentCode}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-900">{item.capacity}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-900">{item.booked}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-900">{available}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="w-48">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-slate-600">{fillRate}%</span>
                        </div>
                        <FillRateBar percentage={fillRate} />
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">
                      {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(item.revenue)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
