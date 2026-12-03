import React from 'react';
import { Package } from 'lucide-react';
import Badge from '../../components/common/Badge';
import { useLanguagePreference } from '../../utils/i18n';

export default function InventoryTab({ inventory = [] }) {
  const { t } = useLanguagePreference();
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            {t('godownTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {t('godownSub')}
          </p>
        </div>
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Kul Items: {inventory.length}
        </span>
      </div>

      {inventory.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-600 dark:text-slate-400 shadow-sm">
          <Package className="w-10 h-10 mx-auto mb-2 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {t('noStock')}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Jaise hi aap Voice Munimji ya WhatsApp se khareed-bikri bolenge, aapka stock register
            apne aap bhar jayega.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {inventory.map((it) => (
            <div
              key={it.sku_id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition shadow-sm"
            >
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base truncate">{it.item_name}</h3>
                  <p className="text-slate-500 dark:text-slate-400 font-mono text-xs mt-0.5">
                    SKU: {it.sku_id}
                  </p>
                </div>
                <Badge variant={it.below_reorder_level ? 'rose' : 'emerald'} className="text-xs shrink-0">
                  {it.below_reorder_level ? 'Maal Kam' : 'Stock Ready'}
                </Badge>
              </div>

              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex justify-between items-baseline">
                <span className="text-sm text-slate-600 dark:text-slate-400">Mojooda Stock:</span>
                <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                  {it.current_stock}{' '}
                  <span className="text-sm font-sans font-normal text-slate-500 dark:text-slate-400">
                    {it.unit}
                  </span>
                </span>
              </div>

              <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                <span>Bhaav (Rate):</span>
                <span className="text-slate-900 dark:text-slate-200 font-mono font-medium">
                  ₹{it.default_unit_price}
                </span>
              </div>

              <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                <span>Reorder Hadd:</span>
                <span className="text-slate-900 dark:text-slate-200 font-mono font-medium">
                  {it.reorder_level} {it.unit}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
