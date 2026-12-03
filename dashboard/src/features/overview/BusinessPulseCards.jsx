import React from 'react';
import { TrendingUp, Wallet, CreditCard, ShieldCheck } from 'lucide-react';
import { useLanguagePreference } from '../../utils/i18n';

export default function BusinessPulseCards({ summary, partyCount = 0 }) {
  const { t } = useLanguagePreference();
  const salesTotal = summary ? summary.sales_total.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00';
  const cashAndUpi = summary ? (summary.cash_received + summary.upi_received).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00';
  const creditExtended = summary ? summary.credit_extended.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00';
  const totalReceivables = summary ? summary.total_receivables_outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Metric 1: Aaj ki Bikri */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-sm font-medium">
          <span>{t('todaySales')}</span>
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
            ₹{salesTotal}
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{summary ? summary.sales_count : 0}</span> pukka bills today
          </div>
        </div>
      </div>

      {/* Metric 2: Galla Cash & UPI */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-sm font-medium">
          <span>{t('cashUpi')}</span>
          <div className="p-2 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
            <Wallet className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
            ₹{cashAndUpi}
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 mt-1 truncate">
            Nagad: ₹{summary ? summary.cash_received : 0} • UPI: ₹{summary ? summary.upi_received : 0}
          </div>
        </div>
      </div>

      {/* Metric 3: Aaj ka Udhaar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-sm font-medium">
          <span>{t('todayUdhaar')}</span>
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <CreditCard className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-xl sm:text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 tracking-tight">
            ₹{creditExtended}
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Vasooli: ₹{summary ? summary.collections_total : 0}
          </div>
        </div>
      </div>

      {/* Metric 4: Kul Udhaar Baaki */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-sm font-medium">
          <span>{t('totalUdhaar')}</span>
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
            ₹{totalReceivables}
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {partyCount} khata parties
          </div>
        </div>
      </div>
    </div>
  );
}
