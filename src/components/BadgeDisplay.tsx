import React from 'react';
import { BadgeConfig } from '../types';
import { BADGE_COLORS } from '../utils/sampleData';

interface BadgeDisplayProps {
  thumbnailBase64?: string;
  badge: BadgeConfig;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export const BadgeIconGlyph: React.FC<{
  value?: string;
  className?: string;
}> = ({ value, className = 'w-6 h-6' }) => {
  if (value === 'icon:watch') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-label="손목시계"
      >
        <path d="M9 2h6l1 4H8l1-4Z" />
        <path d="M8 18h8l-1 4H9l-1-4Z" />
        <circle cx="12" cy="12" r="6" />
        <path d="M12 9v3l2 1.5" />
      </svg>
    );
  }

  if (value === 'icon:ereader') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-label="이북리더기"
      >
        <rect x="4" y="2.5" width="16" height="19" rx="2.5" />
        <rect x="6.5" y="5" width="11" height="12.5" rx="1" />
        <path d="M8.5 8h7" />
        <path d="M8.5 11h7" />
        <path d="M8.5 14h4.5" />
        <path d="M10.5 19.5h3" />
      </svg>
    );
  }

  if (value === 'icon:diary') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-label="다이어리"
      >
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M8.5 3v18" />
        <path d="M13 3v5l1.5-1.2L16 8V3" />
        <path d="M11.5 12h4.5" />
        <path d="M11.5 15.5h3.5" />
      </svg>
    );
  }

  return <span>{value || '✨'}</span>;
};

export const BadgeDisplay: React.FC<BadgeDisplayProps> = ({
  thumbnailBase64,
  badge,
  name,
  size = 'md',
}) => {
  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 rounded-xl text-lg'
      : size === 'lg'
        ? 'w-16 h-16 rounded-2xl text-3xl'
        : 'w-[52px] h-[52px] rounded-2xl text-2xl';

  const svgSizeClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  if (thumbnailBase64) {
    return (
      <img
        src={thumbnailBase64}
        alt={name}
        className={`${sizeClass} object-cover shrink-0 border border-slate-200/80 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-800`}
      />
    );
  }

  const colorObj =
    BADGE_COLORS.find((c) => c.key === badge?.color) || BADGE_COLORS[0];

  return (
    <div
      className={`${sizeClass} ${colorObj.bg} ${colorObj.text} shrink-0 flex items-center justify-center border border-black/5 dark:border-white/5 select-none`}
      aria-label={name}
    >
      <BadgeIconGlyph value={badge?.emoji} className={svgSizeClass} />
    </div>
  );
};
