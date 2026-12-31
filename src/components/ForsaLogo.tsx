import React from 'react';
import forsaOfficialLogo from '../assets/images/forsa_official_logo.png';

interface ForsaLogoProps {
  size?: number;
  className?: string;
}

export const ForsaLogo: React.FC<ForsaLogoProps> = ({ size = 40, className = '' }) => {
  const radius = Math.max(8, Math.round(size * 0.225));
  return (
    <img
      src={forsaOfficialLogo}
      width={size}
      height={size}
      alt="شعار فرصة FORSA"
      style={{ width: size, height: size, borderRadius: radius }}
      className={`object-cover shrink-0 select-none ${className}`}
    />
  );
};
