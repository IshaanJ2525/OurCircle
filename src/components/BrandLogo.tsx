import React from 'react';

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dims =
    size === 'sm'
      ? 'w-7 h-7 squircle-mini'
      : size === 'lg'
        ? 'w-11 h-11 squircle-control'
        : 'w-8 h-8 squircle-icon';

  return (
    <div
      className={`${dims} bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0 border border-black/10 dark:border-white/15 shadow-xs`}
      aria-hidden="true"
    >
      <svg className="w-[62%] h-[62%]" viewBox="0 0 24 24" fill="none">
        <circle
          cx="12"
          cy="12"
          r="7.4"
          stroke="currentColor"
          strokeWidth="2.1"
        />
        <circle
          cx="12"
          cy="12"
          r="2.7"
          fill="#0066CC"
          className="dark:fill-[#0A84FF]"
        />
        <circle
          cx="17.2"
          cy="6.8"
          r="2.35"
          fill="#0D9488"
          stroke="#1D1D1F"
          strokeWidth="1.25"
          className="dark:fill-[#0D9488] dark:stroke-[#F5F5F7]"
        />
      </svg>
    </div>
  );
};
