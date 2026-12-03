import React from 'react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 py-3 px-4 sm:px-6 text-center text-xs text-slate-500 dark:text-slate-400">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
        <div className="truncate">
          SpeakSphere • Bharatiya Dukaan Voice Munimji • Build with Google Gemini
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <a
            href="https://wa.me/919848892720"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-600 dark:text-[#25D366] hover:underline font-medium"
          >
            WhatsApp Sahayata: +91 98488 92720
          </a>
          <span>•</span>
          <span className="font-mono text-slate-500 dark:text-slate-400">asia-south1</span>
        </div>
      </div>
    </footer>
  );
}
