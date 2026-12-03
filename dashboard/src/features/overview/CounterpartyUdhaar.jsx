import React from 'react';
import { CreditCard } from 'lucide-react';
import { useLanguagePreference } from '../../utils/i18n';

export default function CounterpartyUdhaar({ parties = [] }) {
  const { t } = useLanguagePreference();
  return (
    <div className="space-y-3">
      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
        <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        {t('udhaarKhata')}
      </h2>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
        {parties.length === 0 ? (
          <div className="text-center p-4 text-sm text-slate-500 dark:text-slate-400">
            Abhi koi udhaar party nahi hai.
          </div>
        ) : (
          parties.map((p) => (
            <div
              key={p.party_id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-3 text-sm"
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 dark:text-white truncate">{p.display_name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {p.phone || 'Phone missing'}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`font-bold font-mono text-base ${
                    p.current_udhaar_balance > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  ₹{Number(p.current_udhaar_balance).toFixed(2)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Hadd: ₹{p.credit_limit}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
