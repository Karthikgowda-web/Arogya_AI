import React from 'react';

export function BrandLogoSvg({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="rgba(255,255,255,0.14)" />
      <path
        d="M24 8C16 14 11 21 12 29C13 35 18 39 24 40C30 39 35 35 36 29C37 21 32 14 24 8Z"
        fill="#1FA463"
        stroke="#EAF7EF"
        strokeWidth="1.8"
      />
      <path d="M21 21H27V25H31V31H27V35H21V31H17V25H21V21Z" fill="#FFFFFF" />
    </svg>
  );
}

export function AnatomyHologramSvg({ className = 'w-24 h-28' }) {
  return (
    <svg viewBox="0 0 110 130" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="heartGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF7A45" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#E5484D" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#E5484D" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="holoBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7FE0B8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#1FA463" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      {/* Head & Torso Hologram */}
      <circle cx="55" cy="22" r="13" fill="url(#holoBody)" stroke="#7FE0B8" strokeWidth="1.2" strokeOpacity="0.7" />
      <path
        d="M31 50C31 40 41 37 55 37C69 37 79 40 79 50L85 88H74L71 60V120H39V60L36 88H25L31 50Z"
        fill="url(#holoBody)"
        stroke="#7FE0B8"
        strokeWidth="1.2"
        strokeOpacity="0.6"
      />
      {/* Subtle Ribcage Lines */}
      <path d="M43 52H67M41 59H69M43 66H67" stroke="#7FE0B8" strokeWidth="1" strokeOpacity="0.35" strokeLinecap="round" />
      {/* Glowing Heart */}
      <circle cx="58" cy="56" r="16" fill="url(#heartGlow)" />
      <path
        d="M58 63C58 63 50 58 50 53C50 50.5 52 49 54 49C55.8 49 57.2 50 58 51.4C58.8 50 60.2 49 62 49C64 49 66 50.5 66 53C66 58 58 63 58 63Z"
        fill="#FF6B4A"
        stroke="#FFF3DC"
        strokeWidth="1"
      />
    </svg>
  );
}

export function BloodTubeSvg({ className = 'w-24 h-24' }) {
  return (
    <svg viewBox="0 0 110 110" fill="none" className={className} aria-hidden="true">
      <circle cx="55" cy="55" r="46" fill="#EAF7EF" />
      {/* Blood Drop */}
      <path
        d="M39 24C39 24 25 42 25 53C25 60.7 31.3 67 39 67C46.7 67 53 60.7 53 53C53 42 39 24 39 24Z"
        fill="#E5484D"
      />
      <path d="M33 50C33 54 35.5 57.5 39 58.5" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      {/* Test Tube */}
      <rect x="61" y="22" width="18" height="58" rx="9" fill="#FFFFFF" stroke="#14804F" strokeWidth="2.5" />
      <rect x="58" y="18" width="24" height="6" rx="3" fill="#0B4D32" />
      <path d="M63 50H77V71C77 75.4 73.9 78 70 78C66.1 78 63 75.4 63 71V50Z" fill="#E5484D" opacity="0.85" />
      {/* Mint Leaf */}
      <path d="M78 78C86 78 92 71 92 63C84 63 78 69 78 78Z" fill="#1FA463" />
    </svg>
  );
}

export function AlarmClockSvg({ className = 'w-20 h-20' }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="42" fill="#EAF7EF" />
      <path d="M23 26L15 34M73 26L81 34" stroke="#1FA463" strokeWidth="4" strokeLinecap="round" />
      <circle cx="48" cy="51" r="24" fill="#FFFFFF" stroke="#1FA463" strokeWidth="4" />
      <path d="M48 37V51L57 56" stroke="#0B4D32" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 74L28 81M63 74L68 81" stroke="#0B4D32" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function PillShieldSvg({ className = 'w-24 h-20' }) {
  return (
    <svg viewBox="0 0 112 96" fill="none" className={className} aria-hidden="true">
      <ellipse cx="56" cy="48" rx="46" ry="38" fill="#EAF7EF" />
      {/* Capsule */}
      <g transform="rotate(-32 42 52)">
        <rect x="20" y="40" width="44" height="22" rx="11" fill="#3B82F6" />
        <path d="M42 40H53C59.1 40 64 44.9 64 51C64 57.1 59.1 62 53 62H42V40Z" fill="#F59E0B" />
      </g>
      {/* Shield */}
      <path
        d="M72 22L92 30V47C92 60 83 70 72 75C61 70 52 60 52 47V30L72 22Z"
        fill="#1FA463"
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <path d="M64 48L70 54L81 42" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
