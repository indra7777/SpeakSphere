import React from 'react';
import {
  Building2,
  Phone,
  RefreshCw,
  Settings,
  LayoutDashboard,
  Mic,
  ScanText,
  ClipboardCheck,
  BookOpenText,
  Boxes,
} from 'lucide-react';
import { Button } from '@ui-sdk/react/button';
import { useLanguagePreference } from '../../utils/i18n';
import SpeakSphereLogo from '../common/SpeakSphereLogo';

export default function Header({
  session,
  activeTab,
  setActiveTab,
  refreshing,
  onRefresh,
  onLogout,
  onOpenProfile,
  onOpenSettings,
}) {
  const { t } = useLanguagePreference(session?.preferred_language);
  const tabs = [
    { id: 'overview', label: t('tabOverview'), icon: LayoutDashboard },
    { id: 'live', label: t('tabLive'), icon: Mic },
    { id: 'demo', label: t('tabDemo'), icon: ScanText },
    { id: 'candidates', label: t('tabCandidates'), icon: ClipboardCheck },
    { id: 'transactions', label: t('tabTransactions'), icon: BookOpenText },
    { id: 'inventory', label: t('tabInventory'), icon: Boxes },
  ];

  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur sticky top-0 z-40 px-4 sm:px-6 py-3 sm:py-4">
      {/* Top Row: Brand, Dukaan info, Settings, Profile, Refresh & Logout */}
      <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap">
        {/* Brand identity */}
        <div className="flex items-center gap-3 min-w-0">
          <SpeakSphereLogo className="h-10 w-10 shadow-md shadow-emerald-500/20 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base sm:text-lg md:text-xl text-slate-900 dark:text-white tracking-tight truncate">
                SpeakSphere
              </h1>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                {t('munimjiLive')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
              <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
              <span className="text-slate-800 dark:text-slate-200 font-semibold truncate max-w-[140px] sm:max-w-[200px] md:max-w-none">
                {session?.business_name || 'Meri Dukaan'}
              </span>
              {session?.phone_number && (
                <span className="hidden md:inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 text-xs">
                  <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-500" aria-hidden="true" />
                  {session.phone_number}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {session?.is_demo_sandbox && (
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold">
              Judge Demo Sandbox
            </span>
          )}

          {/* Settings Button */}
          {onOpenSettings && (
            <Button
              onClick={onOpenSettings}
              aria-label="Open settings"
              title="Dukaan & Appearance Settings"
              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 transition flex items-center justify-center text-sm cursor-pointer"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Button>
          )}

          {/* Refresh Button */}
          <Button
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh khata data"
            title="Refresh khata & stock"
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 transition flex items-center justify-center text-sm disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-500' : ''}`} aria-hidden="true" />
          </Button>

          {/* User Profile Avatar / Dukaan Setup */}
          <button
            type="button"
            className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800 cursor-pointer group"
            onClick={onOpenProfile}
            title="Edit Dukaan profile"
          >
            {session?.picture ? (
              <img
                src={session.picture}
                alt={session.name || 'Malik Profile'}
                className="w-8 h-8 rounded-full border border-emerald-500/40 object-cover shadow-sm group-hover:border-emerald-500 transition shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-sm group-hover:border-emerald-500 transition shrink-0">
                {(session?.name || session?.email || 'U')[0].toUpperCase()}
              </div>
            )}
            <div className="hidden lg:flex flex-col text-left">
              <span className="text-sm font-semibold text-slate-900 dark:text-white leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition truncate max-w-[110px]">
                {session?.name || 'Malik'}
              </span>
              {session?.phone_number && (
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono leading-tight truncate">
                  {session.phone_number}
                </span>
              )}
            </div>
          </button>

          {/* Sign Out Button */}
          <Button
            onClick={onLogout}
            className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 rounded-lg border border-rose-500/20 transition text-sm font-semibold cursor-pointer"
            title="Sign out"
          >
            {t('exit')}
          </Button>
        </div>
      </div>

      {/* Second Row: Mobile-Responsive Tab Switcher */}
      <nav aria-label="Dukaan Modules" className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/60 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={activeTab === tab.id ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
