import React, { useEffect, useState } from 'react';

interface RuchiraMascotStoryProps {
  className?: string;
}

const SCENE_COUNT = 3;
const SCENE_DURATION_MS = 5600;

/**
 * 3 rotating inline promo animations sitting right after "Ruchira" in the header:
 * 0) Hungry round-bellied foodie -> grabs Ruchira protein bowl -> transforms into flexing bodybuilder
 * 1) Express Ruchira delivery scooter pulling a "HOT & FRESH" banner
 * 2) Mini Ruchira Chef tossing sizzling veggies & flames in a hot wok
 * Tap anytime to jump to the next animation.
 */
export const RuchiraMascotStory: React.FC<RuchiraMascotStoryProps> = ({ className = '' }) => {
  const [scene, setScene] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setScene((s) => (s + 1) % SCENE_COUNT);
      setTick((k) => k + 1);
    }, SCENE_DURATION_MS);
    return () => window.clearInterval(id);
  }, []);

  const handleNext = () => {
    setScene((s) => (s + 1) % SCENE_COUNT);
    setTick((k) => k + 1);
  };

  return (
    <button
      type="button"
      onClick={handleNext}
      title="Tap to switch Ruchira promo animation"
      aria-label="Ruchira animated promotion. Tap to cycle between 3 animations."
      className={`group relative overflow-hidden rounded-full bg-white/80 backdrop-blur-sm border border-[#E7C9A9]/80 hover:border-[#C2410C]/55 shadow-xs h-10 px-2 pb-1 flex flex-col items-center justify-center shrink min-w-[100px] max-w-[180px] md:w-[156px] md:max-w-[156px] lg:w-[224px] lg:max-w-[224px] transition-colors cursor-pointer ${className}`}
    >
      <div key={`${scene}-${tick}`} className="ruchira-scene-enter w-full h-[30px] flex items-center justify-center">
        {scene === 0 && (
          <svg
            viewBox="12 4 260 52"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <line x1="20" y1="51" x2="262" y2="51" stroke="#E7E5E0" strokeWidth="1" strokeDasharray="3 5" />

            {/* Hungry round-bellied foodie */}
            <g className="ruchira-fat-actor">
              <ellipse cx="64" cy="48" rx="5.5" ry="2.8" fill="#44403C" className="ruchira-foot-l" />
              <ellipse cx="78" cy="48" rx="5.5" ry="2.8" fill="#44403C" className="ruchira-foot-r" />
              <path d="M55 30C50 31 49 36 52 39" stroke="#F5CBA7" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              <path d="M87 30C92 31 93 36 90 39" stroke="#F5CBA7" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              <circle cx="71" cy="34" r="14.5" fill="#EA580C" />
              <ellipse cx="73" cy="36.5" rx="9.5" ry="8.5" fill="#FED7AA" />
              <circle cx="71" cy="15" r="9" fill="#F5CBA7" />
              <path d="M63 12C64 5.5 76 5.2 79 11C75 9.5 68 9.5 63 12Z" fill="#292524" />
              <circle cx="68" cy="15" r="1.3" fill="#1C1917" />
              <circle cx="74" cy="15" r="1.3" fill="#1C1917" />
              <ellipse cx="71" cy="19" rx="2.3" ry="1.8" fill="#9A3412" />
              <rect x="13" y="6" width="43" height="16" rx="8" fill="#FFFFFF" stroke="#E7C9A9" strokeWidth="1" />
              <text x="34.5" y="17" textAnchor="middle" fill="#9A3412" fontSize="8" fontWeight="800" fontFamily="sans-serif">
                Hungry!
              </text>
            </g>

            {/* Ruchira Protein Bowl Banner */}
            <g className="ruchira-bowl-actor">
              <path d="M126 10L180 10L175 18L180 26L126 26Z" fill="#C2410C" />
              <text x="150" y="20.5" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" letterSpacing="0.4" fontFamily="sans-serif">
                RUCHIRA
              </text>
              <line x1="126" y1="8" x2="126" y2="46" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M107 33H141C141 43 134 48 124 48C114 48 107 43 107 33Z" fill="#1C1917" />
              <ellipse cx="124" cy="33" rx="17" ry="4.2" fill="#FDE68A" />
              <circle cx="117" cy="32.5" r="3" fill="#16A34A" />
              <circle cx="124" cy="31.8" r="3.4" fill="#EA580C" />
              <circle cx="131" cy="32.5" r="2.8" fill="#16A34A" />
              <text x="148" y="41" fill="#15803D" fontSize="8.5" fontWeight="800" fontFamily="monospace">
                +48g
              </text>
            </g>

            {/* Sparkle poof */}
            <g className="ruchira-poof">
              <circle cx="192" cy="27" r="18" fill="#FDE68A" fillOpacity="0.8" />
              <circle cx="182" cy="17" r="7" fill="#FFFFFF" />
              <circle cx="204" cy="19" r="6" fill="#FED7AA" />
              <path d="M192 7L194 13L200 15L194 17L192 23L190 17L184 15L190 13Z" fill="#C2410C" />
            </g>

            {/* Flexing Bodybuilder */}
            <g className="ruchira-hero-actor">
              <rect x="180" y="45" width="8" height="4.5" rx="2.2" fill="#292524" />
              <rect x="196" y="45" width="8" height="4.5" rx="2.2" fill="#292524" />
              <line x1="186" y1="35" x2="184" y2="46" stroke="#1C1917" strokeWidth="4.8" strokeLinecap="round" />
              <line x1="198" y1="35" x2="200" y2="46" stroke="#1C1917" strokeWidth="4.8" strokeLinecap="round" />
              <g className="ruchira-flex-l">
                <path d="M179 24L168 24L166 14" stroke="#F5CBA7" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <circle cx="171" cy="21.5" r="3.6" fill="#F5CBA7" />
                <circle cx="166" cy="13" r="3.2" fill="#E6B08A" />
              </g>
              <g className="ruchira-flex-r">
                <path d="M205 24L216 24L218 14" stroke="#F5CBA7" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <circle cx="213" cy="21.5" r="3.6" fill="#F5CBA7" />
                <circle cx="218" cy="13" r="3.2" fill="#E6B08A" />
              </g>
              <path d="M176 21H208L199 37H185L176 21Z" fill="#15803D" />
              <text x="192" y="30.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
                R
              </text>
              <circle cx="192" cy="12.5" r="8" fill="#F5CBA7" />
              <path d="M185 10C186 4.2 197 4 199 9.5C195 8 189 8 185 10Z" fill="#292524" />
              <circle cx="189.2" cy="12" r="1.2" fill="#1C1917" />
              <circle cx="194.8" cy="12" r="1.2" fill="#1C1917" />
              <path d="M188.5 15.5C190.5 17.8 193.5 17.8 195.5 15.5" stroke="#7C2D12" strokeWidth="1.4" strokeLinecap="round" fill="none" />
              <path d="M225 9L226.5 13L230.5 14.5L226.5 16L225 20L223.5 16L219.5 14.5L223.5 13Z" fill="#F59E0B" />
              <rect x="225" y="24" width="46" height="16" rx="8" fill="#15803D" />
              <text x="248" y="35" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
                Strong!
              </text>
            </g>
          </svg>
        )}

        {scene === 1 && (
          <svg
            viewBox="0 4 260 52"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <line x1="8" y1="49" x2="252" y2="49" stroke="#E7C9A9" strokeWidth="1.5" strokeDasharray="6 6" />
            <g className="ruchira-scooter-actor">
              <g className="ruchira-scooter-bob">
                {/* Speed dashes */}
                <line x1="18" y1="30" x2="36" y2="30" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
                <line x1="10" y1="38" x2="30" y2="38" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />

                {/* Trailing promo banner */}
                <g className="ruchira-banner-wave">
                  <path d="M40 12H112L106 21L112 30H40Z" fill="#C2410C" />
                  <text x="74" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" letterSpacing="0.3" fontFamily="sans-serif">
                    HOT &amp; FRESH
                  </text>
                </g>
                <line x1="112" y1="21" x2="124" y2="28" stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" />

                {/* Scooter body */}
                <path d="M124 38H166L172 28H156L148 38" fill="#15803D" />
                <rect x="121" y="26" width="22" height="14" rx="4" fill="#C2410C" />
                <text x="132" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
                  R
                </text>
                {/* Wheels */}
                <circle cx="132" cy="43" r="6" fill="#1C1917" />
                <circle cx="132" cy="43" r="2.2" fill="#FED7AA" />
                <circle cx="168" cy="43" r="6" fill="#1C1917" />
                <circle cx="168" cy="43" r="2.2" fill="#FED7AA" />
                {/* Rider + helmet */}
                <circle cx="152" cy="17" r="7" fill="#EA580C" />
                <path d="M153 16H159C159 19 156 20 153 20Z" fill="#FFF7ED" />
                <path d="M148 25L156 32L166 28" stroke="#1C1917" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                {/* Fast badge */}
                <rect x="180" y="13" width="44" height="16" rx="8" fill="#1C1917" />
                <text x="202" y="24" textAnchor="middle" fill="#FDE68A" fontSize="8" fontWeight="800" fontFamily="sans-serif">
                  Fast!
                </text>
              </g>
            </g>
          </svg>
        )}

        {scene === 2 && (
          <svg
            viewBox="10 4 252 52"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <line x1="20" y1="50" x2="252" y2="50" stroke="#E7C9A9" strokeWidth="1" strokeDasharray="3 5" />

            {/* Left badge */}
            <rect x="16" y="18" width="60" height="18" rx="9" fill="#C2410C" />
            <text x="46" y="30" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
              FRESH WOK
            </text>

            {/* Cute Mini Chef */}
            <circle cx="104" cy="36" r="12" fill="#FFFFFF" stroke="#E7E5E0" strokeWidth="1.2" />
            <circle cx="104" cy="20" r="8" fill="#F5CBA7" />
            {/* Chef Toque Hat */}
            <path d="M95 14C94 8 100 5 104 8C108 5 114 8 113 14Z" fill="#FFFFFF" stroke="#D6D3CD" strokeWidth="1" />
            <rect x="96" y="13" width="16" height="4" rx="1.5" fill="#C2410C" />
            <circle cx="101.2" cy="19.5" r="1.2" fill="#1C1917" />
            <circle cx="106.8" cy="19.5" r="1.2" fill="#1C1917" />
            <path d="M100.5 23C102.5 25 105.5 25 107.5 23" stroke="#9A3412" strokeWidth="1.4" strokeLinecap="round" fill="none" />

            {/* Wok tossing veggies & flames */}
            <g className="ruchira-wok-arm">
              <line x1="112" y1="34" x2="132" y2="34" stroke="#F5CBA7" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="128" y1="34" x2="144" y2="34" stroke="#44403C" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M140 31H180C180 41 171 46 160 46C149 46 140 41 140 31Z" fill="#1C1917" />
            </g>

            {/* Flames underneath */}
            <path d="M150 47C152 41 155 41 157 47Z" fill="#F59E0B" className="ruchira-flame" />
            <path d="M158 47C161 38 165 38 167 47Z" fill="#EA580C" className="ruchira-flame" />
            <path d="M167 47C169 42 172 42 174 47Z" fill="#F59E0B" className="ruchira-flame" />

            {/* Veggies tossing up */}
            <circle cx="150" cy="24" r="3.5" fill="#16A34A" className="ruchira-veggie-arc" />
            <circle cx="161" cy="21" r="4" fill="#EA580C" className="ruchira-veggie-arc-delay" />
            <circle cx="171" cy="24" r="3.2" fill="#F59E0B" className="ruchira-veggie-arc" />

            {/* Right sparkle badge */}
            <path d="M196 10L197.5 14L201.5 15.5L197.5 17L196 21L194.5 17L190.5 15.5L194.5 14Z" fill="#F59E0B" />
            <rect x="200" y="20" width="54" height="18" rx="9" fill="#15803D" />
            <text x="227" y="32" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
              5★ TASTE
            </text>
          </svg>
        )}
      </div>

      {/* Tiny 3-scene indicator dots */}
      <div className="flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((idx) => (
          <span
            key={idx}
            className={`h-1 rounded-full transition-all duration-300 ${
              scene === idx ? 'w-3 bg-[#C2410C]' : 'w-1 bg-[#D6B89A]'
            }`}
          />
        ))}
      </div>
    </button>
  );
};
