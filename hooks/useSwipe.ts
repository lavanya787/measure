import React, { useEffect, useRef } from 'react';

interface SwipeHandlers {
  onSwipeRight?: () => void;
  onSwipeLeft?: () => void;
}

export const useSwipe = (
  ref: React.RefObject<HTMLElement | null>,
  { onSwipeRight, onSwipeLeft }: SwipeHandlers
) => {
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleStart = (e: TouchEvent) => {
      touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const handleEnd = (e: TouchEvent) => {
      if (!touchStart.current) return;
      
      const touchEnd = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      const dx = touchEnd.x - touchStart.current.x;
      const dy = touchEnd.y - touchStart.current.y;

      // Thresholds: min distance 60px, max vertical deviation 50px
      if (Math.abs(dx) > 60 && Math.abs(dy) < 50) {
        if (dx > 0 && onSwipeRight) onSwipeRight();
        else if (dx < 0 && onSwipeLeft) onSwipeLeft();
      }
      touchStart.current = null;
    };

    el.addEventListener('touchstart', handleStart);
    el.addEventListener('touchend', handleEnd);
    
    return () => {
      el.removeEventListener('touchstart', handleStart);
      el.removeEventListener('touchend', handleEnd);
    };
  }, [ref, onSwipeRight, onSwipeLeft]);
};