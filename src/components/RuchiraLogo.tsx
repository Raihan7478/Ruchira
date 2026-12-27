import React from 'react';

interface RuchiraLogoProps {
  className?: string;
}

export const RuchiraLogo: React.FC<RuchiraLogoProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <rect width="40" height="40" rx="12" fill="#C2410C" />
    {/* Subtle warm inner highlight */}
    <rect x="1.5" y="1.5" width="37" height="37" rx="10.5" stroke="#FDBA74" strokeOpacity="0.35" strokeWidth="1" />
    {/* Steam / Flame curls rising from the bowl */}
    <path
      d="M15.5 14.5C15.5 12.2 17 11.4 17 9.5M20.5 13.5C20.5 10.7 22.3 9.7 22.3 7.5M25 14.8C25 12.8 26.2 12 26.2 10.5"
      stroke="#FFEDD5"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Bowl rim */}
    <path
      d="M8.5 19.5H31.5C31.5 26.4 26.4 31.5 20 31.5C13.6 31.5 8.5 26.4 8.5 19.5Z"
      fill="#FFF7ED"
    />
    {/* Bowl base accent */}
    <path
      d="M14.5 32.5H25.5"
      stroke="#FFEDD5"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Leaf / herb garnishing inside rim */}
    <path
      d="M12.5 19.5C14 16.5 18 15.8 20.5 17.8C22.5 16.2 26.2 16.6 27.8 19.5"
      fill="#16A34A"
      fillOpacity="0.9"
    />
    <path
      d="M11.2 22.2C14 23.6 26 23.6 28.8 22.2"
      stroke="#C2410C"
      strokeOpacity="0.28"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);
