import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { isSafeMediaUrl } from '../services/mediaUpload';

interface UserAvatarProps {
  src?: string | null;
  name?: string;
  sizeClass?: string;
  roundedClass?: string;
  iconClass?: string;
  bgClass?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name = 'مستخدم فرصة',
  sizeClass = 'w-10 h-10',
  roundedClass = 'rounded-full',
  iconClass = 'w-5 h-5',
  bgClass = 'bg-[#8B5E3C] text-white',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const safeSrc = !failed && isSafeMediaUrl(src) ? src! : null;

  if (safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={`صورة ${name}`}
        onError={() => setFailed(true)}
        className={`${sizeClass} ${roundedClass} object-cover shrink-0 bg-[#E7D5BC]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} ${roundedClass} ${bgClass} flex items-center justify-center shrink-0`}
    >
      <User className={iconClass} />
    </span>
  );
};
