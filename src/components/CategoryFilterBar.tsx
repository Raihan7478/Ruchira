import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CategoryFilterOption {
  id: string;
  label: string;
  count?: number;
}

interface CategoryFilterBarProps {
  options: CategoryFilterOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export const CategoryFilterBar: React.FC<CategoryFilterBarProps> = ({
  options,
  selectedId,
  onSelect,
}) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;

    const handleScroll = () => updateScrollState();
    el.addEventListener('scroll', handleScroll, { passive: true });

    const observer = new ResizeObserver(() => updateScrollState());
    observer.observe(el);
    window.addEventListener('resize', updateScrollState);

    return () => {
      el.removeEventListener('scroll', handleScroll);
      observer.disconnect();
      window.removeEventListener('resize', updateScrollState);
    };
  }, [options.length, updateScrollState]);

  const revealSelectedWithNeighbors = useCallback(
    (id: string, behavior: ScrollBehavior = 'smooth') => {
      const container = scrollerRef.current;
      const idx = options.findIndex((o) => o.id === id);
      if (!container || idx < 0) return;

      const activeBtn = buttonRefs.current.get(id);
      if (!activeBtn) return;

      const nextOpt = options[idx + 1];
      const prevOpt = options[idx - 1];
      const nextBtn = nextOpt ? buttonRefs.current.get(nextOpt.id) : undefined;
      const prevBtn = prevOpt ? buttonRefs.current.get(prevOpt.id) : undefined;

      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const padLeft = 16;
      const padRight = nextBtn ? 44 : 16; // leave space so the right chevron never hides the peeking item

      const activeLeft = activeBtn.offsetLeft;
      const activeRight = activeLeft + activeBtn.offsetWidth;

      // Right boundary we want visible: active button + generous peek (or full next button if it fits)
      const nextPeekWidth = nextBtn ? Math.min(nextBtn.offsetWidth, 128) + 8 : 0;
      const desiredRight = activeRight + nextPeekWidth + padRight;

      // Left boundary we want visible: active button + peek of previous button
      const prevPeekWidth = prevBtn ? Math.min(prevBtn.offsetWidth, 72) + 8 : 0;
      const desiredLeft = Math.max(0, activeLeft - prevPeekWidth - padLeft);

      const viewLeft = container.scrollLeft;
      const viewRight = viewLeft + container.clientWidth;

      let target = viewLeft;
      if (desiredRight > viewRight) {
        target = desiredRight - container.clientWidth;
        // Never push the selected button itself off the left edge on very small screens
        const maxLeftForActive = Math.max(0, activeLeft - padLeft);
        target = Math.min(target, maxLeftForActive);
      } else if (desiredLeft < viewLeft) {
        target = desiredLeft;
        // Still keep the right edge of the active button comfortably visible
        const minRightForActive = activeRight + padRight - container.clientWidth;
        target = Math.max(target, minRightForActive);
      }

      const clamped = Math.max(0, Math.min(maxScroll, target));
      container.scrollTo({ left: clamped, behavior });
    },
    [options],
  );

  useEffect(() => {
    revealSelectedWithNeighbors(selectedId, 'smooth');
  }, [selectedId, revealSelectedWithNeighbors]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleSelect = (id: string) => {
    if (dragState.current.moved) {
      dragState.current.moved = false;
      return;
    }
    onSelect(id);
    // Even if re-clicking the same tab, gently re-reveal its neighbor option
    revealSelectedWithNeighbors(id, 'smooth');
  };

  // Mouse click-and-drag support (prevents accidental text highlighting while panning)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || e.pointerType !== 'mouse') return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) {
      dragState.current.moved = true;
      el.scrollLeft = dragState.current.scrollLeft - dx;
    }
  };

  const onPointerEnd = () => {
    dragState.current.active = false;
  };

  return (
    <div className="relative flex-1 min-w-0">
      {/* Scrollable track */}
      <div
        ref={scrollerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={onPointerEnd}
        role="tablist"
        aria-label="Menu categories"
        className="flex items-center gap-1.5 p-1.5 bg-[#F2F0EC] rounded-2xl overflow-x-auto no-scrollbar select-none cursor-grab active:cursor-grabbing"
      >
        {options.map((opt) => {
          const isSelected = selectedId === opt.id;
          return (
            <button
              key={opt.id}
              ref={(node) => {
                if (node) {
                  buttonRefs.current.set(opt.id, node);
                } else {
                  buttonRefs.current.delete(opt.id);
                }
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelect(opt.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all select-none cursor-pointer ${
                isSelected
                  ? 'bg-white text-[#1C1917] shadow-sm ring-1 ring-[#E7E5E0]'
                  : 'text-[#57534E] hover:text-[#1C1917] hover:bg-white/50'
              }`}
            >
              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C] shrink-0" aria-hidden="true" />}
              <span>{opt.label}</span>
              {typeof opt.count === 'number' && (
                <span
                  className={`font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-md ${
                    isSelected ? 'bg-[#FFF7ED] text-[#C2410C]' : 'bg-[#E7E5E0]/70 text-[#78716C]'
                  }`}
                >
                  {opt.count}
                </span>
              )}
            </button>
          );
        })}
        {/* Subtle trailing spacer so the last tab clears the right scroll control */}
        <div className="w-6 shrink-0" aria-hidden="true" />
      </div>

      {/* Left fade + arrow button when scrolled right */}
      {canScrollLeft && (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-1 rounded-l-2xl bg-gradient-to-r from-[#F2F0EC] via-[#F2F0EC]/90 to-transparent w-12">
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            aria-label="Scroll categories left"
            className="pointer-events-auto w-7 h-7 rounded-full bg-white border border-[#D6D3CD] shadow-sm text-[#1C1917] hover:text-[#C2410C] hover:border-[#C2410C] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Right fade + arrow button signaling more categories/variants */}
      {canScrollRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center justify-end pr-1 rounded-r-2xl bg-gradient-to-l from-[#F2F0EC] via-[#F2F0EC]/90 to-transparent w-12">
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            aria-label="Scroll categories right"
            className="pointer-events-auto w-7 h-7 rounded-full bg-white border border-[#D6D3CD] shadow-sm text-[#1C1917] hover:text-[#C2410C] hover:border-[#C2410C] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
