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
      aria-label="شعار تطبيق فرصة FORSA"
    >
      <defs>
        <linearGradient id="forsaSkyBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#forsaSkyBg)" />
      {/* Subtle deep navy arc grounding motion */}
      <path d="M12 52C21 46 39 46 52 50" stroke="#0B2545" strokeOpacity="0.22" strokeWidth="3.5" strokeLinecap="round" />
      {/* Bright star representing ambition & opportunity */}
      <path
        d="M16.5 11L18.1 14.3L21.7 14.8L19.1 17.3L19.7 20.9L16.5 19.2L13.3 20.9L13.9 17.3L11.3 14.8L14.9 14.3L16.5 11Z"
        fill="#FDE047"
      />
      {/* Forward-moving green arrow */}
      <path
        d="M35 28L50 13M50 13H40.5M50 13V22.5"
        stroke="#16A34A"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Stylized person striding forward */}
      <circle cx="29.5" cy="19.5" r="5" fill="#FFFFFF" />
      <path
        d="M19 46L26 32.5L32.5 36.5L37.5 46M26 32.5L19 35.5M32.5 36.5L39.5 30.5"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
