import React, { useState } from 'react';
import { Coffee, Flame, Leaf, Utensils } from 'lucide-react';
import type { MenuItem } from '../types/index.ts';

const TONE_STYLES: Record<
  NonNullable<MenuItem['visualTone']>,
  { bg: string; accent: string; fg: string; label: string }
> = {
  ember: { bg: 'from-[#F6ECE6] via-[#EFE1D6] to-[#E6CFC0]', accent: '#C2410C', fg: '#7C2D12', label: 'Flame Seared' },
  herb: { bg: 'from-[#EDF3EC] via-[#DFEBE0] to-[#CEE0CF]', accent: '#15803D', fg: '#14532D', label: 'Fresh Greens' },
  citrus: { bg: 'from-[#FAF1E1] via-[#F4E4C8] to-[#EDD4AA]', accent: '#B45309', fg: '#78350F', label: 'Crisp & Bright' },
  berry: { bg: 'from-[#F8ECEC] via-[#F0DBDB] to-[#E6C4C4]', accent: '#BE123C', fg: '#881337', label: 'Chilled Craft' },
  espresso: { bg: 'from-[#EFECE8] via-[#E2DCD4] to-[#D4CBC0]', accent: '#57534E', fg: '#292524', label: 'Roasted Blend' },
  oat: { bg: 'from-[#F4F1EB] via-[#EAE5DC] to-[#DFD8CC]', accent: '#78716C', fg: '#292524', label: 'Warm Grain' },
};

interface DishVisualProps {
  name: string;
  imageUrl?: string;
  visualTone?: MenuItem['visualTone'];
  protein?: number;
  calories?: number;
  className?: string;
}

export const DishVisual: React.FC<DishVisualProps> = ({
  name,
  imageUrl,
  visualTone = 'oat',
  protein,
  calories,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const style = TONE_STYLES[visualTone] || TONE_STYLES.oat;

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#F2F0EC] ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const Icon =
    visualTone === 'espresso' || visualTone === 'berry'
      ? Coffee
      : visualTone === 'ember'
        ? Flame
        : visualTone === 'herb'
          ? Leaf
          : Utensils;

  // Cohesive culinary editorial artwork card for secondary items or image fallbacks
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${style.bg} flex flex-col justify-between p-5 ${className}`}
      role="img"
      aria-label={name}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide" style={{ color: style.fg }}>
          {style.label}
        </span>
        <div
          className="w-9 h-9 rounded-full bg-white/75 flex items-center justify-center"
          style={{ color: style.accent }}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>

      {/* Minimalist plate/bowl geometric SVG illustration */}
      <svg
        viewBox="0 0 180 90"
        className="w-full max-w-[170px] mx-auto my-2 opacity-80"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="90" cy="64" rx="68" ry="18" fill="white" fillOpacity="0.65" />
        <path
          d="M36 52C36 67 60 76 90 76C120 76 144 67 144 52H36Z"
          fill={style.accent}
          fillOpacity="0.16"
        />
        <ellipse cx="90" cy="52" rx="54" ry="14" stroke={style.accent} strokeOpacity="0.45" strokeWidth="1.5" />
        <circle cx="72" cy="48" r="7" fill={style.accent} fillOpacity="0.28" />
        <circle cx="96" cy="44" r="9" fill={style.accent} fillOpacity="0.2" />
        <circle cx="114" cy="50" r="6" fill={style.accent} fillOpacity="0.32" />
      </svg>

      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums" style={{ color: style.fg }}>
        <span>{calories !== undefined ? `${calories} kcal` : 'Freshly made'}</span>
        <span>{protein !== undefined ? `${protein}g protein` : ''}</span>
      </div>
    </div>
  );
};
