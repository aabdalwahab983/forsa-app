import React from 'react';

interface ForsaLogoProps {
  size?: number;
  className?: string;
}

export const ForsaLogo: React.FC<ForsaLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="شعار سوق فرصة - السوق المصري الأصيل"
    >
      <defs>
        <linearGradient id="forsaSouqBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A26E45" />
          <stop offset="55%" stopColor="#8B5E3C" />
          <stop offset="100%" stopColor="#6D472B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#forsaSouqBg)" />
      {/* Subtle warm geometric border frame */}
      <rect x="4" y="4" width="56" height="56" rx="14" stroke="#F5EFE6" strokeOpacity="0.18" strokeWidth="1.5" />
      {/* Traditional Egyptian market awning roof */}
      <path
        d="M14 25L18.5 16H45.5L50 25"
        fill="#D4A017"
      />
      <path
        d="M12.5 25.5C12.5 29 15.2 31.2 18.2 31.2C21.2 31.2 23.6 29 23.6 25.5C23.6 29 26.2 31.2 29.2 31.2C32 31.2 34.4 29 34.4 25.5C34.4 29 37 31.2 40 31.2C42.9 31.2 45.4 29 45.4 25.5C45.4 29 48.2 31.2 51.5 31.2V25.5H12.5Z"
        fill="#F5EFE6"
      />
      {/* Market stall stripes */}
      <path d="M25.5 16L24 25.5M38.5 16L40 25.5" stroke="#6D472B" strokeWidth="2.2" strokeOpacity="0.55" />
      {/* Arched doorway representing authentic Egyptian bazaar */}
      <path
        d="M17.5 32.5V48.5H46.5V32.5"
        stroke="#F5EFE6"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25.5 48.5V41C25.5 36.8 28.4 33.8 32 33.8C35.6 33.8 38.5 36.8 38.5 41V48.5"
        fill="#D4A017"
        stroke="#F5EFE6"
        strokeWidth="2.2"
      />
      {/* Warm star/sun accent above awning */}
      <circle cx="32" cy="11" r="2.6" fill="#FBE6C5" />
    </svg>
  );
};
