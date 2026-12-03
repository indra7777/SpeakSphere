import React from 'react';
import { Button } from '@ui-sdk/react/button';
import Badge from '../../components/common/Badge';
import { useLanguagePreference } from '../../utils/i18n';

export default function CandidatesTab({ candidates = [], onConfirmCandidate }) {
  const { t } = useLanguagePreference();
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            {t('kachaParchaTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {t('kachaParchaSub')}
          </p>
        </div>
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Kul Parcha: {candidates.length}
        </span>
      </div>

      {candidates.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-600 dark:text-slate-400 text-sm shadow-sm">
          Abhi koi Kacha Parcha pending nahi hai.
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-3">
            {candidates.map((c) => (
              <div
                key={c.candidate_id}
                className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-base text-slate-900 dark:text-white truncate">
                      {c.extracted_snapshot?.buyer_name || c.extracted_snapshot?.party_name || 'Grahak'}
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all mt-0.5">
                      ID: {c.candidate_id}
                    </div>
                  </div>
                  <Badge
                    className="text-xs shrink-0"
                    variant={
                      c.posting_status === 'POSTED'
                        ? 'emerald'
                        : c.posting_status === 'NEEDS_REVIEW'
                        ? 'amber'
                        : c.posting_status === 'CANCELLED'
                        ? 'slate'
                        : 'sky'
                    }
                  >
                    {c.posting_status}
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Kul Rakam:</span>
                  <span className="font-bold font-mono text-slate-900 dark:text-white text-base">
                    ₹{c.extracted_snapshot?.total_amount != null ? Number(c.extracted_snapshot.total_amount).toFixed(2) : '0.00'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Jama: ₹{c.extracted_snapshot?.amount_paid || 0}</span>
                  <span>Udhaar: ₹{c.extracted_snapshot?.credit_amount || 0}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">{c.validation_status}</span>
                </div>

                {c.posting_status === 'PENDING_CONFIRMATION' && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <Button
                      onClick={() => onConfirmCandidate(c.candidate_id)}
                      pendingAnnouncement="Committing to Pukka Khata"
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition shadow-sm text-center cursor-pointer"
                    >
                      {t('pakkaKaro')}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase text-xs tracking-wider border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3.5">Parcha ID</th>
                    <th className="p-3.5">Party / Grahak</th>
                    <th className="p-3.5">Kul Rakam</th>
                    <th className="p-3.5">Jama / Udhaar</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Jaanch</th>
                    <th className="p-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {candidates.map((c) => (
                    <tr key={c.candidate_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="p-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {c.candidate_id}
                      </td>
                      <td className="p-3.5 font-semibold text-slate-900 dark:text-white">
                        {c.extracted_snapshot?.buyer_name || c.extracted_snapshot?.party_name || 'N/A'}
                      </td>
                      <td className="p-3.5 font-bold font-mono text-slate-900 dark:text-white">
                        ₹{c.extracted_snapshot?.total_amount != null ? Number(c.extracted_snapshot.total_amount).toFixed(2) : '0.00'}
                      </td>
                      <td className="p-3.5 font-mono">
                        ₹{c.extracted_snapshot?.amount_paid || 0} / ₹{c.extracted_snapshot?.credit_amount || 0}
                      </td>
                      <td className="p-3.5">
                        <Badge
                          className="text-xs"
                          variant={
                            c.posting_status === 'POSTED'
                              ? 'emerald'
                              : c.posting_status === 'NEEDS_REVIEW'
                              ? 'amber'
                              : c.posting_status === 'CANCELLED'
                              ? 'slate'
                              : 'sky'
                          }
                        >
                          {c.posting_status}
                        </Badge>
                      </td>
                      <td className="p-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">{c.validation_status}</td>
                      <td className="p-3.5">
                        {c.posting_status === 'PENDING_CONFIRMATION' ? (
                          <Button
                            onClick={() => onConfirmCandidate(c.candidate_id)}
                            pendingAnnouncement="Committing to Pukka Khata"
                            className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-sm transition cursor-pointer"
                          >
                            {t('pakkaKaro')}
                          </Button>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">—</span>
                        )}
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
