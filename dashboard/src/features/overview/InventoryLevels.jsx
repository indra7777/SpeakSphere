import React from 'react';
import { Package } from 'lucide-react';
import { useLanguagePreference } from '../../utils/i18n';

export default function InventoryLevels({ inventory = [] }) {
  const { t } = useLanguagePreference();
  return (
    <div className="space-y-3 pt-2">
      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
        <Package className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
        {t('godownStock')}
      </h2>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
        {inventory.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">
            Godown mein abhi koi maal darj nahi hai.
          </div>
        ) : (
          inventory.map((item) => (
            <div
              key={item.sku_id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-3 text-sm"
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 dark:text-white truncate">{item.item_name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Bhaav: ₹{item.default_unit_price} / {item.unit}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`font-bold font-mono text-base ${
                    item.below_reorder_level
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {item.current_stock}{' '}
                  <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">
                    {item.unit}
                  </span>
                </div>
                {item.below_reorder_level && (
                  <span className="inline-block mt-0.5 text-xs px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20 font-medium">
                    Maal Kam (Min: {item.reorder_level})
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
