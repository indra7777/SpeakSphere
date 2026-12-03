import React, { useState } from 'react';
import {
  Building2,
  Phone,
  User,
  Mail,
  ShieldCheck,
  RefreshCw,
  MapPin,
  Store,
  FileBadge2,
  Globe,
  Zap,
} from 'lucide-react';
import { Button } from '@ui-sdk/react/button';

const SHOP_CATEGORIES = [
  'Kirana & Grocery',
  'Hardware & Cement',
  'Textiles & Apparel',
  'Electronics & Mobile',
  'Pharmacy & Medical',
  'Wholesale & Mandi',
  'General Retail / Services',
];

const VOICE_LANGUAGES = [
  { code: 'en', script: 'Latin', label: 'English (Hinglish)' },
  { code: 'hi', script: 'Devanagari', label: 'हिन्दी (Hindi)' },
  { code: 'te', script: 'Telugu', label: 'తెలుగు (Telugu)' },
];

export default function OnboardingModal({ session, onComplete, onCancel }) {
  const defaultBiz =
    session?.business_name &&
    !session.business_name.includes("'s Business") &&
    !session.business_name.includes("'s Shop")
      ? session.business_name
      : '';

  const [name, setName] = useState(session?.name || '');
  const [phoneNumber, setPhoneNumber] = useState(session?.phone_number || '');
  const [businessName, setBusinessName] = useState(defaultBiz);
  const [shopCategory, setShopCategory] = useState(session?.shop_category || SHOP_CATEGORIES[0]);
  const [city, setCity] = useState(session?.city || '');
  const [gstin, setGstin] = useState(session?.gstin || '');
  const [preferredLanguage, setPreferredLanguage] = useState(session?.preferred_language || 'en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanBiz = businessName.trim();
    const cleanPhone = phoneNumber.trim();
    const cleanCity = city.trim();
    const cleanGstin = gstin.trim().toUpperCase();

    if (!cleanName) {
      setError('Please provide your owner or profile name.');
      return;
    }
    if (!cleanPhone) {
      setError('Please enter your mobile number for WhatsApp & ledger syncing.');
      return;
    }
    if (!cleanBiz) {
      setError('Please provide your shop or MSME business name.');
      return;
    }
    if (cleanGstin && !/^[0-9A-Z]{15}$/.test(cleanGstin)) {
      setError('GSTIN must be 15 alphanumeric characters (or leave it blank).');
      return;
    }

    const langObj =
      VOICE_LANGUAGES.find((l) => l.code === preferredLanguage) || VOICE_LANGUAGES[0];

    setLoading(true);
    try {
      await onComplete({
        name: cleanName,
        phone_number: cleanPhone,
        business_name: cleanBiz,
        shop_category: shopCategory,
        city: cleanCity,
        gstin: cleanGstin,
        preferred_language: langObj.code,
        script_preference: langObj.script,
      });
    } catch (err) {
      setError(err.message || 'Failed to save shop setup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboard-heading"
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-5 sm:p-8 space-y-5 text-left relative my-auto max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start gap-4">
          {session?.picture ? (
            <img
              src={session.picture}
              alt={session.name || 'Merchant'}
              className="w-12 h-12 rounded-2xl border-2 border-emerald-500/40 object-cover shadow-lg shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-slate-950 shadow-lg shadow-emerald-500/20 shrink-0">
              <Zap className="w-6 h-6" aria-hidden="true" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <span>Step 2 of 2 • MSME Shop Setup</span>
            </div>
            <h2 id="onboard-heading" className="text-lg font-bold text-white tracking-tight mt-0.5">
              Set up your SpeakSphere Shop
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Confirm your shop and contact details to activate your voice ledger, stock books, and
              PDF invoices.
            </p>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium"
          >
            {error}
          </div>
        )}

        {/* Setup Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Verified Google Email */}
          <div>
            <label
              htmlFor="onboard-email"
              className="text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between"
            >
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                Google Account Email
              </span>
              <span className="text-[10px] text-emerald-400 font-normal flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" /> OAuth Verified
              </span>
            </label>
            <input
              id="onboard-email"
              type="email"
              value={session?.email || ''}
              disabled
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-400 cursor-not-allowed font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Owner Name */}
            <div>
              <label
                htmlFor="onboard-name"
                className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                Owner Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="onboard-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                required
                maxLength={120}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Mobile Number */}
            <div>
              <label
                htmlFor="onboard-phone"
                className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                Mobile Number <span className="text-rose-400">*</span>
              </label>
              <input
                id="onboard-phone"
                name="phone_number"
                type="tel"
                autoComplete="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+91 98765 43210"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono placeholder:font-sans focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Shop / Business Name */}
          <div>
            <label
              htmlFor="onboard-business"
              className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
              Shop / MSME Business Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="onboard-business"
              name="business_name"
              type="text"
              autoComplete="organization"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Sri Balaji Textiles & Traders"
              required
              maxLength={150}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Shop Category */}
            <div>
              <label
                htmlFor="onboard-category"
                className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5"
              >
                <Store className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                Shop Category
              </label>
              <select
                id="onboard-category"
                name="shop_category"
                value={shopCategory}
                onChange={(e) => setShopCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              >
                {SHOP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* City / Town */}
            <div>
              <label
                htmlFor="onboard-city"
                className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                City / Town
              </label>
              <input
                id="onboard-city"
                name="city"
                type="text"
                autoComplete="address-level2"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Hyderabad, Telangana"
                maxLength={100}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Counter Voice Language */}
            <div>
              <label
                htmlFor="onboard-language"
                className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                Counter Voice Language
              </label>
              <select
                id="onboard-language"
                name="preferred_language"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              >
                {VOICE_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional GSTIN */}
            <div>
              <label
                htmlFor="onboard-gstin"
                className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5"
              >
                <FileBadge2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                GSTIN <span className="text-[10px] font-normal text-slate-500">(Optional)</span>
              </label>
              <input
                id="onboard-gstin"
                name="gstin"
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="36AABCU9603R1ZM"
                maxLength={15}
                spellCheck={false}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center gap-3">
            <Button
              type="submit"
              disabled={loading}
              pendingAnnouncement="Saving shop setup"
              className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Saving Shop Setup...</span>
                </>
              ) : (
                <span>Save &amp; Open Counter OS</span>
              )}
            </Button>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs transition"
              >
                {session?.needs_onboarding ? 'Sign out' : 'Cancel'}
              </button>
            )}
          </div>
        </form>

        <div className="text-center pt-2 border-t border-slate-800/80 text-[11px] text-slate-500">
          Encrypted tenant storage • Multi-tenant isolation in PostgreSQL
        </div>
      </div>
    </div>
  );
}
