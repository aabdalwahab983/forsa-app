import React from 'react';
import forsaIconImg from '../assets/images/forsa_icon_master_1798685860655.jpg';

interface ForsaLogoProps {
  size?: number;
  className?: string;
}

export const ForsaLogo: React.FC<ForsaLogoProps> = ({ size = 40, className = '' }) => {
  const radius = Math.max(8, Math.round(size * 0.24));
  return (
    <img
      src={forsaIconImg}
      width={size}
      height={size}
      alt="شعار فرصة FORSA"
      style={{ width: size, height: size, borderRadius: radius }}
      className={`object-cover shrink-0 select-none border border-[#E5D7C4] bg-[#F5EFE6] ${className}`}
    />
  );
};
