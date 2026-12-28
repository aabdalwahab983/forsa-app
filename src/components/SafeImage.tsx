import React, { useState } from 'react';
import { Gift, Home, Shirt, ShoppingBag, Sparkles, Watch } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackIcon?: 'perfume' | 'craft' | 'home' | 'apparel' | 'gift' | 'accessory' | 'general';
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackIcon = 'general',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  const iconClass = 'w-10 h-10 text-[#0B2545]/70';
  const iconNode = (() => {
    switch (fallbackIcon) {
      case 'perfume':
        return <Sparkles className={iconClass} />;
      case 'home':
        return <Home className={iconClass} />;
      case 'apparel':
        return <Shirt className={iconClass} />;
      case 'gift':
        return <Gift className={iconClass} />;
      case 'accessory':
        return <Watch className={iconClass} />;
      default:
        return <ShoppingBag className={iconClass} />;
    }
  })();

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-sky-50 via-slate-100 to-emerald-50 text-center p-4 ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="w-16 h-16 rounded-2xl bg-white/80 flex items-center justify-center shadow-sm">
        {iconNode}
      </div>
      {fallbackLabel && (
        <span className="text-xs font-medium text-slate-600 max-w-[18ch] leading-snug">
          {fallbackLabel}
        </span>
      )}
    </div>
  );
};
