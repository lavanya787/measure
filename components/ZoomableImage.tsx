import React, { useRef, useState, useEffect } from 'react';

interface ZoomableImageProps {
  src: string;
  alt: string;
  className?: string;
  onSwipeBack?: () => void;
  style?: React.CSSProperties;
  heatmapGrid?: number[][]; // Optional 10x10 confidence grid
}

const ZoomableImage: React.FC<ZoomableImageProps> = ({ 
  src, 
  alt, 
  className, 
  onSwipeBack, 
  style,
  heatmapGrid 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const transformRef = useRef(transform);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });

  // Sync ref with state
  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);
  
  // Refs for gesture tracking
  const gesture = useRef({
    startScale: 1,
    startDist: 0,
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0,
    isZooming: false,
    isPanning: false,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 2) {
            gesture.current.isZooming = true;
            gesture.current.isPanning = false;
            const dist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            );
            gesture.current.startDist = dist;
            gesture.current.startScale = transformRef.current.scale;
        } else if (e.touches.length === 1) {
            gesture.current.isPanning = true;
            gesture.current.startX = e.touches[0].clientX;
            gesture.current.startY = e.touches[0].clientY;
            gesture.current.initialX = transformRef.current.x;
            gesture.current.initialY = transformRef.current.y;
        }
    };

    const handleTouchMove = (e: TouchEvent) => {
        if (gesture.current.isZooming && e.touches.length === 2) {
            e.preventDefault();
            const dist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            );
            const newScale = Math.min(Math.max(1, gesture.current.startScale * (dist / gesture.current.startDist)), 5);
            setTransform(prev => ({ ...prev, scale: newScale }));
        } else if (gesture.current.isPanning && e.touches.length === 1) {
            if (transformRef.current.scale > 1) {
                e.preventDefault(); // Stop scrolling when panning zoomed image
                const dx = e.touches[0].clientX - gesture.current.startX;
                const dy = e.touches[0].clientY - gesture.current.startY;
                setTransform(prev => ({
                    ...prev,
                    x: gesture.current.initialX + dx,
                    y: gesture.current.initialY + dy
                }));
            }
        }
    };

    const handleTouchEnd = (e: TouchEvent) => {
         // Check for swipe back if scale is 1
         if (gesture.current.isPanning && transformRef.current.scale === 1 && onSwipeBack) {
             const dx = e.changedTouches[0].clientX - gesture.current.startX;
             const dy = e.changedTouches[0].clientY - gesture.current.startY;
             if (dx > 60 && Math.abs(dy) < 50) {
                 onSwipeBack();
             }
         }
         
         if (e.touches.length === 0) {
             gesture.current.isPanning = false;
             gesture.current.isZooming = false;
         }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd);
    return () => {
        el.removeEventListener('touchstart', handleTouchStart);
        el.removeEventListener('touchmove', handleTouchMove);
        el.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onSwipeBack]);

  const handleReset = () => {
      setTransform({ scale: 1, x: 0, y: 0 });
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setImgSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight });
  };

  return (
    <div ref={containerRef} className={`relative overflow-hidden touch-none ${className}`} onDoubleClick={handleReset}>
        {/* Main Image */}
        <img 
            src={src} 
            alt={alt} 
            onLoad={handleImageLoad}
            className="w-full h-full object-contain transition-transform duration-75 ease-linear will-change-transform origin-center"
            style={{ 
                transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                ...style 
            }}
        />

        {/* Heatmap Overlay */}
        {heatmapGrid && heatmapGrid.length > 0 && imgSize.w > 0 && (
          <svg 
            viewBox={`0 0 ${imgSize.w} ${imgSize.h}`} 
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-75 ease-linear will-change-transform origin-center"
            style={{ 
               transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
               mixBlendMode: 'normal'
            }}
          >
            {heatmapGrid.map((row, rIndex) => 
               row.map((score, cIndex) => {
                 const cellW = imgSize.w / row.length;
                 const cellH = imgSize.h / heatmapGrid.length;
                 
                 // Color Logic: 
                 // Low confidence: Transparent/Reddish
                 // High confidence: Green/Blue
                 // 0 -> Red (0 hue), 100 -> Green (120 hue)
                 const hue = (score / 100) * 120;
                 // Alpha: Only show meaningful confidence clearly
                 const alpha = 0.1 + (score / 100) * 0.4; // 0.1 to 0.5 opacity

                 return (
                   <rect
                     key={`${rIndex}-${cIndex}`}
                     x={cIndex * cellW}
                     y={rIndex * cellH}
                     width={cellW}
                     height={cellH}
                     fill={`hsla(${hue}, 100%, 50%, ${alpha})`}
                     stroke="none"
                   />
                 );
               })
            )}
          </svg>
        )}

        {/* Zoom Indicator */}
        {transform.scale > 1 && (
             <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-white text-xs px-2 py-1 rounded-md pointer-events-none border border-white/10 z-10">
                 {transform.scale.toFixed(1)}x
             </div>
        )}
    </div>
  );
};

export default ZoomableImage;