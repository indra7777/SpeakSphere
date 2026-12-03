import React, { useState } from 'react';
import {
  Volume2,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
  Mic,
  CheckCircle2,
  Eye,
  EyeOff,
  Zap,
  Settings,
} from 'lucide-react';
import { Button } from '@ui-sdk/react/button';
import { Field, FieldLabel } from '@ui-sdk/react/field';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@ui-sdk/react/password-input';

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
  onBackToLanding,
  onOpenSettings,
  loginError,
}) {
  const [showDemoForm, setShowDemoForm] = useState(false);

  const handleLanguagePick = (lang) => {
    speakGreeting(lang);
    onSelectLanguage?.(lang);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {onBackToLanding ? (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Overview</span>
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2.5">
            {onOpenSettings && (
              <Button
                onClick={onOpenSettings}
                aria-label="Open theme settings"
                title="Appearance & Theme Settings"
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 transition cursor-pointer"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <span className="h-7 w-7 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950">
                <Zap className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>SpeakSphere Munimji</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="flex-1 grid place-items-center p-4 sm:p-6">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Product Context & Trust */}
          <section className="lg:col-span-6 space-y-6 text-left hidden lg:block">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shadow-sm">
              <Mic className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Gemini Live • Sub-800ms Voice Ledger</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                Sign in to your voice-first shop counter
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Record Hinglish, Hindi, and Telugu sales by voice, verify with a 3-second spoken
                read-back, and commit atomic double-entry records to PostgreSQL.
              </p>
            </div>

            <ul className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Split UPI + Cash + Udhaar validation with HITL credit-limit gates</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Live SKU stock reflection and instant GST/Tax PDF invoices</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <span>Cloud KMS-signed quarterly financial attestation for MSME loans</span>
              </li>
            </ul>

            {/* Mini Counter Sample Card */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900 dark:text-slate-200">Sample Counter Commit</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  KMS Verified
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 italic">
                &ldquo;Ramesh ko 4 bags cement diya, ₹1200 UPI aur ₹800 udhaar&rdquo;
              </p>
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-sm">
                <span className="font-bold text-slate-900 dark:text-white">₹2,000 Posted</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">Cement: 50 → 46 units</span>
              </div>
            </div>
          </section>

          {/* Right Column: Sign-In Card */}
          <section className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="p-6 sm:p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl dark:shadow-2xl space-y-6 text-center">
              {/* Mobile Brand Header */}
              <div className="space-y-1.5">
                <div className="mx-auto h-11 w-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-slate-950 shadow-lg shadow-emerald-500/20 lg:hidden">
                  <Zap className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Sign in to SpeakSphere
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Choose your counter language, then sign in with Google or launch the Judge Demo.
                </p>
              </div>

              {/* Step 1: Audio-Assisted Language Picker */}
              <div className="text-left space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center">
                  1. Choose Language (Tap to Hear)
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {LANGUAGES.map((lang) => {
                    const active = selectedLanguage === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleLanguagePick(lang)}
                        className={`p-3 rounded-xl border text-center transition flex flex-col items-center gap-1 ${
                          active
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-300 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-1 font-bold text-sm sm:text-base">
                          <span>{lang.label}</span>
                          <Volume2 className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400 leading-tight">{lang.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: 1-Tap Google Sign-In */}
              <div className="pt-1 flex flex-col items-center space-y-3 w-full">
                {googleClientId ? (
                  <div
                    id="google-signin-btn"
                    className="min-h-[44px] flex justify-center items-center w-full"
                  >
                    <div className="animate-pulse text-sm text-slate-500 dark:text-slate-400">
                      Loading Google Sign-In...
                    </div>
                  </div>
                ) : (
                  <Button
                    onClick={() => onGoogleLogin('test:indra.gottipati7@gmail.com')}
                    pendingAnnouncement="Signing in with Google"
                    className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 dark:bg-white dark:hover:bg-slate-100 text-slate-900 border border-slate-300 dark:border-transparent font-semibold py-2.5 px-4 rounded-xl shadow-sm transition text-sm cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Continue with Google (1-Tap)</span>
                  </Button>
                )}

                {loginError && (
                  <p role="alert" className="text-sm text-rose-600 dark:text-rose-400 font-medium">
                    {loginError}
                  </p>
                )}
              </div>

              {/* 1-Click Seeded Judge Demo Sandbox */}
              <div className="pt-1 space-y-2">
                <Button
                  onClick={onDemoSandbox}
                  pendingAnnouncement="Launching Judge Demo Sandbox"
                  className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 px-4 rounded-xl text-sm shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>1-Click Judge Demo Sandbox</span>
                </Button>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Pre-loaded with realistic data to test live voice, negative-stock sales, split
                  payments, and PDF invoices — zero setup required.
                </p>
              </div>

              {/* Optional Legacy Demo Credentials */}
              <div className="pt-1">
                {!showDemoForm ? (
                  <button
                    type="button"
                    onClick={() => setShowDemoForm(true)}
                    className="text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 underline transition"
                  >
                    Sign in with Demo credentials
                  </button>
                ) : (
                  <form
                    onSubmit={onDemoLogin}
                    className="space-y-3.5 text-left bg-slate-50 dark:bg-slate-950/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <div>
                      <label
                        htmlFor="demo-username"
                        className="block text-sm text-slate-700 dark:text-slate-300 font-medium mb-1"
                      >
                        Username
                      </label>
                      <input
                        id="demo-username"
                        name="username"
                        type="text"
                        defaultValue="demo"
                        autoComplete="username"
                        spellCheck={false}
                        autoCapitalize="none"
                        enterKeyHint="next"
                        required
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <Field name="password" required className="space-y-1">
                      <FieldLabel className="block text-sm text-slate-700 dark:text-slate-300 font-medium">
                        Password
                      </FieldLabel>
                      <PasswordInput
                        name="password"
                        autoComplete="current-password"
                        required
                        className="relative flex items-center"
                      >
                        <PasswordInputControl
                          id="demo-password"
                          placeholder="••••••••"
                          enterKeyHint="done"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg pl-3 pr-9 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                        />
                        <PasswordInputToggle
                          aria-label="Show password"
                          className="absolute right-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 p-1 rounded cursor-pointer"
                        >
                          {(state) =>
                            state.visible ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )
                          }
                        </PasswordInputToggle>
                      </PasswordInput>
                    </Field>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="submit"
                        className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 px-3 rounded-lg text-sm transition"
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDemoForm(false)}
                        className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 text-sm px-3 py-2.5"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
                Google OAuth identity • PostgreSQL ACID Ledger • Multi-tenant RLS
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
