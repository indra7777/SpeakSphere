import React, { useState } from 'react';
import { Volume2, Sparkles } from 'lucide-react';

const LANGUAGES = [
  {
    code: 'en',
    script: 'Latin',
    label: 'English',
    sub: 'Tap to hear',
    greeting: 'Welcome to SpeakSphere. Tap Continue with Google or open the Judge Demo.',
    speechLang: 'en-IN',
  },
  {
    code: 'hi',
    script: 'Devanagari',
    label: 'हिन्दी',
    sub: 'सुनने के लिए टैप करें',
    greeting: 'स्पीकस्फीयर में आपका स्वागत है। बोलकर बिल और स्टॉक लिखें।',
    speechLang: 'hi-IN',
  },
  {
    code: 'te',
    script: 'Telugu',
    label: 'తెలుగు',
    sub: 'వినడానికి నొక్కండి',
    greeting: 'స్పీక్‌స్ఫియర్‌కు స్వాగతం. మాట్లాడి బిల్లు మరియు స్టాక్ నమోదు చేయండి.',
    speechLang: 'te-IN',
  },
];

function speakGreeting(langObj) {
  try {
    document.documentElement.lang = langObj.code;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(langObj.greeting);
      utter.lang = langObj.speechLang;
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    }
  } catch (_) {
    // Ignore if speech synthesis is blocked
  }
}

export default function LoginView({
  googleClientId,
  selectedLanguage = 'en',
  onSelectLanguage,
  onGoogleLogin,
  onDemoSandbox,
  onDemoLogin,
  loginError,
}) {
  const [showDemoForm, setShowDemoForm] = useState(false);

  const handleLanguagePick = (lang) => {
    speakGreeting(lang);
    onSelectLanguage?.(lang);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 grid place-items-center p-3 sm:p-4">
      <div className="w-full max-w-md p-6 sm:p-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl space-y-5 text-center">
        {/* Brand Icon */}
        <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-slate-950 text-2xl shadow-lg shadow-emerald-500/20">
          ⚡
        </div>

        {/* Title */}
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">SpeakSphere</h1>
          <p className="text-xs text-slate-400 mt-1">
            Voice-First Counter Ledger &amp; Inventory for Indian MSMEs
          </p>
        </div>

        {/* Step 1: Audio-Assisted Language Picker */}
        <div className="text-left space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 text-center">
            1. Choose Language (Tap to Hear)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGES.map((lang) => {
              const active = selectedLanguage === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleLanguagePick(lang)}
                  className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center gap-1 ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300 shadow-sm'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1 font-bold text-sm">
                    <span>{lang.label}</span>
                    <Volume2 className="w-3 h-3 opacity-75" />
                  </div>
                  <span className="text-[10px] text-slate-400 leading-tight">{lang.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: 1-Tap Google Sign-In */}
        <div className="pt-1 flex flex-col items-center space-y-3 w-full">
          {googleClientId ? (
            <div id="google-signin-btn" className="min-h-[44px] flex justify-center items-center w-full">
              <div className="animate-pulse text-xs text-slate-500">Loading Google Sign-In...</div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onGoogleLogin('test:indra.gottipati7@gmail.com')}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 font-semibold py-2.5 px-4 rounded-xl shadow transition text-xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              Continue with Google (1-Tap)
            </button>
          )}

          {loginError && <p role="alert" className="text-xs text-rose-400 font-medium">{loginError}</p>}
        </div>

        {/* 1-Click Seeded Judge Demo Sandbox */}
        <div className="pt-1 space-y-2">
          <button
            type="button"
            onClick={onDemoSandbox}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>1-Click Judge Demo Sandbox</span>
          </button>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Pre-loaded with realistic data so evaluators can immediately test live voice,
            negative-stock sales, split payments, and PDF invoices — zero setup required.
          </p>
        </div>

        {/* Optional Legacy Demo Credentials */}
        <div className="pt-1">
          {!showDemoForm ? (
            <button
              type="button"
              onClick={() => setShowDemoForm(true)}
              className="text-xs text-slate-500 hover:text-slate-300 underline transition"
            >
              Sign in with Demo credentials
            </button>
          ) : (
            <form onSubmit={onDemoLogin} className="space-y-3 text-left bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-400 font-medium mb-1">Username</label>
                <input
                  name="username"
                  defaultValue="demo"
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 font-medium mb-1">Password</label>
                <input
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-1.5 px-3 rounded-lg text-xs transition"
                >
                  Demo Sign-In
                </button>
                <button
                  type="button"
                  onClick={() => setShowDemoForm(false)}
                  className="text-slate-400 hover:text-slate-200 text-xs px-2"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="pt-3 border-t border-slate-800/80 text-[11px] text-slate-500">
          Google OAuth identity • PostgreSQL ACID Ledger • Multi-tenant RLS
        </div>
      </div>
    </main>
  );
}
