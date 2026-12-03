import React from 'react';

export default function SpeakSphereLogo({ className = 'w-10 h-10', alt = 'SpeakSphere Logo' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={alt}
    >
      <defs>
        <linearGradient id="speaksphere-grad" x1="2" y1="38" x2="38" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="55%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#speaksphere-grad)" />
      {/* Sphere orbit ring */}
      <circle cx="20" cy="20" r="13.5" stroke="#020617" strokeOpacity="0.16" strokeWidth="1.5" />
      {/* Voice waveform + ledger bars */}
      <rect x="11" y="16" width="3" height="8" rx="1.5" fill="#020617" />
      <rect x="16" y="11" width="3.2" height="18" rx="1.6" fill="#020617" />
      <rect x="21.2" y="13.5" width="3.2" height="13" rx="1.6" fill="#020617" />
      <rect x="26.4" y="16.5" width="2.8" height="7" rx="1.4" fill="#020617" />
    </svg>
  );
}
