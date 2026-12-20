import React from 'react';
import { BadgeConfig } from '../types';
import { BADGE_COLORS } from '../utils/sampleData';

interface BadgeDisplayProps {
  thumbnailBase64?: string;
  badge: BadgeConfig;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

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
      <span>{badge?.emoji || '✨'}</span>
    </div>
  );
};
