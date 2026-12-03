import React from 'react';
import { FileText } from 'lucide-react';
import Badge from '../../components/common/Badge';
import { useLanguagePreference } from '../../utils/i18n';

export default function TransactionsTab({ transactions = [] }) {
  const { t: tr } = useLanguagePreference();
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            {tr('khataBahiTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {tr('khataBahiSub')}
          </p>
        </div>
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Kul Entries: {transactions.length}
        </span>
      </div>

      {transactions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-600 dark:text-slate-400 text-sm shadow-sm">
          {tr('noTxns')}
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-3">
            {transactions.map((t) => (
              <div
                key={t.txn_id}
                className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-base text-slate-900 dark:text-white block truncate">
                      {t.intent}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      Party: {t.party_id}
                    </span>
                  </div>
                  <Badge variant="emerald" className="text-xs shrink-0">{t.status || 'PAKKA'}</Badge>
                </div>

                <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Kul Rakam:</span>
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-base">
                    ₹{((t.total_minor || 0) / 100).toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Udhaar: ₹{((t.credit_minor || 0) / 100).toFixed(2)}</span>
                  <span>{t.business_date || 'Aaj'}</span>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400 truncate max-w-[160px]">{t.txn_id}</span>
                  {t.intent === 'SALE_INVOICE' && (
                    <a
                      className="inline-flex items-center gap-1.5 underline text-sky-600 dark:text-sky-400 hover:text-sky-500 font-medium text-sm"
                      href={`/api/v1/dashboard/transactions/${encodeURIComponent(t.txn_id)}/invoice`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" /> {tr('pakkaBillPdf')}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase text-xs tracking-wider border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3.5">Txn ID</th>
                    <th className="p-3.5">Tarikh</th>
                    <th className="p-3.5">Prakar (Intent)</th>
                    <th className="p-3.5">Party</th>
                    <th className="p-3.5">Kul Rakam (₹)</th>
                    <th className="p-3.5">Udhaar (₹)</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {transactions.map((t) => (
                    <tr key={t.txn_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="p-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        <div>{t.txn_id}</div>
                        {t.intent === 'SALE_INVOICE' && (
                          <a
                            className="inline-flex items-center gap-1 underline text-sky-600 dark:text-sky-400 hover:text-sky-500 mt-1 font-sans text-xs font-medium"
                            href={`/api/v1/dashboard/transactions/${encodeURIComponent(t.txn_id)}/invoice`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <FileText className="w-3.5 h-3.5" aria-hidden="true" /> {tr('pakkaBillPdf')}
                          </a>
                        )}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">{t.business_date || 'Aaj'}</td>
                      <td className="p-3.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {t.intent}
                      </td>
                      <td className="p-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {t.party_id}
                      </td>
                      <td className="p-3.5 font-bold font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        ₹{((t.total_minor || 0) / 100).toFixed(2)}
                      </td>
                      <td className="p-3.5 font-mono text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        ₹{((t.credit_minor || 0) / 100).toFixed(2)}
                      </td>
                      <td className="p-3.5">
                        <Badge variant="emerald" className="text-xs">{t.status || 'PAKKA'}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
