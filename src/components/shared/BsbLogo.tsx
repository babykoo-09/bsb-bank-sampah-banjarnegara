'use client';

import React from 'react';

export const BSB_LOGO_SRC = '/assets/aistudio/logo-bsb_1238eff5.png';

interface BsbLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'splash';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BsbLogoProps['size']>, string> = {
  xs: 'h-6 w-auto',
  sm: 'h-8 w-auto',
  md: 'h-10 w-auto',
  lg: 'h-14 w-auto',
  splash: 'h-20 sm:h-24 w-auto',
};

export const BsbLogo: React.FC<BsbLogoProps> = ({
  size = 'sm',
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
      <img
        src={BSB_LOGO_SRC}
        alt="Logo Bank Sampah Banjarnegara (BSB)"
        referrerPolicy="no-referrer"
        className={`${SIZE_CLASSES[size]} object-contain select-none`}
      />
    </span>
  );
};
