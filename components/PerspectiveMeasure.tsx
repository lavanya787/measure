import React, { useState, useRef, useEffect } from 'react';
import { ReferenceObject, MeasurementResult, Point } from '../types';
import { getEdgeMap, snapToEdge, warpPerspective, isCvLoaded } from '../utils/cvUtils';
import { detectReferenceBox } from '../services/geminiService';
import { Check, X, Move, Scan, Maximize2, RotateCcw, Download, Eye, Wand2, Loader2 } from 'lucide-react';

interface PerspectiveMeasureProps {
  imageSrc: string;
  referenceObject: ReferenceObject;
  onConfirm: (result: MeasurementResult) => void;
  onCancel: () => void;
}

type Mode = 'CALIBRATE' | 'MEASURE';

const PerspectiveMeasure: React.FC<PerspectiveMeasureProps> = ({
  imageSrc,
  referenceObject,
  onConfirm,
  onCancel
}) => {
  const [mode, setMode] = useState<Mode>('CALIBRATE');
  const [warpedImage, setWarpedImage] = useState<string | null>(null);
  const [cvReady, setCvReady] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  
  // Calibration Points (TL, TR, BR, BL)
  const [calibPoints, setCalibPoints] = useState<Point[]>([
    {x: 100, y: 100}, {x: 300, y: 100}, {x: 300, y: 250}, {x: 100, y: 250}
  ]);
  
  // Measurement Points (Start, End)
  const [measurePoints, setMeasurePoints] = useState<Point[]>([
    {x: 50, y: 50}, {x: 200, y: 200}
  ]);

  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const [edgeMap, setEdgeMap] = useState<Uint8Array | null>(null);
  
  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  
  // Magnifier
  const [magnifier, setMagnifier] = useState<{x: number, y: number, show: boolean}>({x: 0, y: 0, show: false});

  useEffect(() => {
    const checkCv = setInterval(() => {
      if (isCvLoaded()) {
        setCvReady(true);
        clearInterval(checkCv);
      }
    }, 500);
    return () => clearInterval(checkCv);
  }, []);

  // Initialize Edge Map when image loads
  const handleImageLoad = () => {
    if (imgRef.current && isCvLoaded()) {
      // Small delay to ensure render
      setTimeout(() => {
        const map = getEdgeMap(imgRef.current!);
        setEdgeMap(map);
      }, 100);
    }
  };

  const handleAiDetect = async () => {
    if (isDetecting || !imgRef.current) return;
    
    setIsDetecting(true);
    try {
      const box = await detectReferenceBox(imageSrc, referenceObject.name);
      
      if (box && imgRef.current) {
         const w = imgRef.current.naturalWidth;
         const h = imgRef.current.naturalHeight;
         
         // Convert normalized 0-100 to pixels
         const x1 = (box.xmin / 100) * w;
         const x2 = (box.xmax / 100) * w;
         const y1 = (box.ymin / 100) * h;
         const y2 = (box.ymax / 100) * h;
         
         // Set 4 corners based on bounding box (TL, TR, BR, BL)
         // This is a starting point; user might need to adjust for perspective (trapezoid)
         setCalibPoints([
             { x: x1, y: y1 },
             { x: x2, y: y1 },
             { x: x2, y: y2 },
             { x: x1, y: y2 }
         ]);
      } else {
        alert("AI couldn't confidentally locate the object. Please place points manually.");
      }
    } catch (e) {
      console.error(e);
      alert("AI detection failed.");
    } finally {
      setIsDetecting(false);
    }
  };

  // ---------------- Interaction Handlers ----------------

  const getImgCoords = (e: React.MouseEvent | React.TouchEvent): Point => {
    if (!containerRef.current || !imgRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    
    // Calculate relative percentage and map to natural image size
    const xPct = (clientX - rect.left) / rect.width;
    const yPct = (clientY - rect.top) / rect.height;
    
    return {
      x: xPct * imgRef.current.naturalWidth,
      y: yPct * imgRef.current.naturalHeight
    };
  };

  const handleStart = (index: number, e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setActivePointIndex(index);
    const coords = getImgCoords(e);
    setMagnifier({ x: coords.x, y: coords.y, show: true });
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (activePointIndex === null) return;
    e.preventDefault();
    
    const rawCoords = getImgCoords(e);
    let finalCoords = rawCoords;

    // Edge Snapping (only in calibrate mode usually useful)
    if (mode === 'CALIBRATE' && edgeMap && imgRef.current) {
      const snapped = snapToEdge(rawCoords.x, rawCoords.y, imgRef.current.naturalWidth, edgeMap, 20);
      if (snapped) finalCoords = snapped;
    }

    setMagnifier({ x: finalCoords.x, y: finalCoords.y, show: true });

    if (mode === 'CALIBRATE') {
      const newPoints = [...calibPoints];
      newPoints[activePointIndex] = finalCoords;
      setCalibPoints(newPoints);
    } else {
      const newPoints = [...measurePoints];
      newPoints[activePointIndex] = finalCoords;
      setMeasurePoints(newPoints);
    }
  };

  const handleEnd = () => {
    setActivePointIndex(null);
    setMagnifier(prev => ({ ...prev, show: false }));
  };

  // ---------------- Logic ----------------

  const handleWarp = async () => {
    if (!imgRef.current) return;
    
    // Calculate the pixel width of the selected region in the source image
    // This ensures that if we crop a small part, we still treat it as having density
    // For a high quality scanner, we want 1:1 pixel mapping ideally
    
    const topWidth = Math.hypot(calibPoints[1].x - calibPoints[0].x, calibPoints[1].y - calibPoints[0].y);
    const bottomWidth = Math.hypot(calibPoints[2].x - calibPoints[3].x, calibPoints[2].y - calibPoints[3].y);
    const avgWidthPx = (topWidth + bottomWidth) / 2;
    
    const leftHeight = Math.hypot(calibPoints[3].x - calibPoints[0].x, calibPoints[3].y - calibPoints[0].y);
    const rightHeight = Math.hypot(calibPoints[2].x - calibPoints[1].x, calibPoints[2].y - calibPoints[1].y);
    const avgHeightPx = (leftHeight + rightHeight) / 2;

    // Determine scale dynamically: 
    // If the object is known (e.g., Credit Card), we want high res, so maximize pixels
    // Let's use the actual pixel dimensions of the crop for high quality output
    
    let w = avgWidthPx;
    let h = avgHeightPx;
    
    // If we want to force the aspect ratio of the known object:
    // This is useful for "Un-warping" perfectly to the reference shape
    // But for a generic scanner, we might trust the crop. 
    // Since this is "Precision Measure" mode based on Reference Object, we should enforce Aspect Ratio
    
    const aspectRatio = referenceObject.widthMm / referenceObject.heightMm;
    
    // Adjust dimensions to match aspect ratio while keeping max resolution
    if (w / h > aspectRatio) {
        // Width is dominant, adjust height
        h = w / aspectRatio;
    } else {
        // Height is dominant, adjust width
        w = h * aspectRatio;
    }

    // Ensure we don't downscale too much (min 5px/mm rule from before, but likely much higher now)
    // This approach preserves the 'scanner quality' of the original image
    
    try {
      const url = await warpPerspective(imgRef.current, calibPoints, w, h);
      setWarpedImage(url);
      setMode('MEASURE');
      // Reset measure points to center
      setMeasurePoints([{x: w * 0.3, y: h * 0.5}, {x: w * 0.7, y: h * 0.5}]);
    } catch (err) {
      console.error(err);
      alert("Calibration failed. Please try points again.");
    }
  };

  const calculateDistance = (): number => {
    if (!imgRef.current) return 0;
    
    const topWidth = Math.hypot(calibPoints[1].x - calibPoints[0].x, calibPoints[1].y - calibPoints[0].y);
    const bottomWidth = Math.hypot(calibPoints[2].x - calibPoints[3].x, calibPoints[2].y - calibPoints[3].y);
    const avgPixelWidth = (topWidth + bottomWidth) / 2;
    
    const imageWidthPx = imgRef.current.naturalWidth;
    const fovRad = 65 * (Math.PI / 180);
    const focalLengthPx = (imageWidthPx / 2) / Math.tan(fovRad / 2);
    
    const distanceMm = (referenceObject.widthMm * focalLengthPx) / avgPixelWidth;
    
    return distanceMm;
  };

  const calculateResults = () => {
    if (!imgRef.current) return;
    
    const p1 = measurePoints[0];
    const p2 = measurePoints[1];
    const distPx = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    
    // Calculate MM per Pixel based on the warped output dimensions
    // We know the warped image represents exactly widthMm x heightMm
    // Warped width is `warpedImage.width` (which we calculated as w in handleWarp)
    // Since we don't have the explicit 'w' variable here, we re-derive or pass it.
    // However, simplest way: The ratio of pixels in the crop vs real mm
    
    // We can just rely on the fact that the Warp *enforced* the aspect ratio and bounds of the reference object.
    // So the width of the warped image === referenceObject.widthMm logically.
    // But we need the pixel width of the warped image to get the ratio.
    
    // For simplicity in this logic without reading the image tag again:
    // We can use the scale from the previous step if stored, OR:
    // Since we are in MEASURE mode, the user is measuring on the warped image.
    // We can assume the warping was correct.
    
    // Let's grab the actual rendered width/height if possible, but the logic 
    // should be robust.
    
    // Re-calc the assumed warp width from the calibration points to get the ratio
    const topWidth = Math.hypot(calibPoints[1].x - calibPoints[0].x, calibPoints[1].y - calibPoints[0].y);
    const bottomWidth = Math.hypot(calibPoints[2].x - calibPoints[3].x, calibPoints[2].y - calibPoints[3].y);
    const avgWidthPx = (topWidth + bottomWidth) / 2;
    
    // Correction: handleWarp adjusts 'w' to match aspect ratio.
    const leftHeight = Math.hypot(calibPoints[3].x - calibPoints[0].x, calibPoints[3].y - calibPoints[0].y);
    const rightHeight = Math.hypot(calibPoints[2].x - calibPoints[1].x, calibPoints[2].y - calibPoints[1].y);
    const avgHeightPx = (leftHeight + rightHeight) / 2;
    
    let w = avgWidthPx;
    let h = avgHeightPx;
    const aspectRatio = referenceObject.widthMm / referenceObject.heightMm;
    if (w / h > aspectRatio) h = w / aspectRatio;
    else w = h * aspectRatio;
    
    const mmPerPx = referenceObject.widthMm / w;
    
    const lengthMm = distPx * mmPerPx;
    const distMm = calculateDistance();
    
    onConfirm({
      lengthMm: lengthMm,
      breadthMm: 0, 
      areaMm2: 0,
      distanceMm: distMm,
      confidence: 95,
      reasoning: "Precision measurement using high-res perspective correction."
    });
  };

  const handleExport = () => {
    if (warpedImage) {
        const a = document.createElement('a');
        a.href = warpedImage;
        a.download = `scanner_export_${Date.now()}.jpg`; // Changed extension to jpg generally or based on data url
        a.click();
    }
  };

  // ---------------- Rendering ----------------

  const currentImgSrc = mode === 'CALIBRATE' ? imageSrc : warpedImage!;
  const points = mode === 'CALIBRATE' ? calibPoints : measurePoints;

  const renderOverlay = () => {
     if (!imgRef.current || !containerRef.current) return null;
     
     const rect = containerRef.current.getBoundingClientRect();
     // If warped, the natural dimensions change.
     // In CALIBRATE, imgRef is the original image.
     // In MEASURE, imgRef is the warped image.
     const nw = imgRef.current.naturalWidth;
     const nh = imgRef.current.naturalHeight;
     
     const scaleX = rect.width / nw;
     const scaleY = rect.height / nh;

     return (
       <div className="absolute inset-0 pointer-events-none">
          {/* Connecting Lines */}
          <svg className="w-full h-full">
            <polygon 
               points={points.map(p => `${p.x * scaleX},${p.y * scaleY}`).join(' ')}
               fill={mode === 'CALIBRATE' ? "rgba(59, 130, 246, 0.2)" : "none"}
               stroke={mode === 'CALIBRATE' ? "#3b82f6" : "#22c55e"}
               strokeWidth="2"
            />
             {/* Measure Line specific */}
             {mode === 'MEASURE' && (
                 <line 
                   x1={points[0].x * scaleX} y1={points[0].y * scaleY}
                   x2={points[1].x * scaleX} y2={points[1].y * scaleY}
                   stroke="#22c55e" strokeWidth="3"
                 />
             )}
          </svg>

          {/* Touch Points */}
          {points.map((p, i) => (
            <div
              key={i}
              className="absolute w-8 h-8 -ml-4 -mt-4 bg-white/30 rounded-full flex items-center justify-center border-2 border-white pointer-events-auto touch-none"
              style={{ 
                  left: p.x * scaleX, 
                  top: p.y * scaleY,
                  borderColor: mode === 'CALIBRATE' ? '#3b82f6' : '#22c55e'
              }}
              onTouchStart={(e) => handleStart(i, e)}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
              onMouseDown={(e) => handleStart(i, e)}
            >
                <div className="w-2 h-2 bg-white rounded-full pointer-events-none" />
            </div>
          ))}
       </div>
     );
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white animate-in fade-in">
       {/* Toolbar */}
       <div className="p-3 bg-black/50 backdrop-blur border-b border-gray-800 flex justify-between items-center z-20">
         <div className="flex items-center gap-2">
            <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full">
                <X size={20} />
            </button>
            {mode === 'CALIBRATE' && (
                <button 
                  onClick={handleAiDetect}
                  disabled={isDetecting}
                  className="bg-purple-600/80 hover:bg-purple-600 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-purple-400/50 transition-all disabled:opacity-50"
                >
                    {isDetecting ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
                    AI Detect
                </button>
            )}
         </div>
         
         <div className="text-center">
             <h3 className="text-sm font-bold flex items-center gap-2 justify-center">
               <Scan size={16} className="text-blue-400" /> 
               {mode === 'CALIBRATE' ? 'Perspective Calib' : 'Precision Measure'}
             </h3>
         </div>

         {mode === 'CALIBRATE' ? (
             <button 
               onClick={handleWarp}
               disabled={!cvReady} 
               className="bg-blue-600 text-xs px-3 py-1.5 rounded-full font-bold disabled:opacity-50 flex items-center gap-1"
             >
               {cvReady ? 'WARP & SCAN' : 'Loading...'} <Maximize2 size={12} />
             </button>
         ) : (
             <button 
               onClick={calculateResults}
               className="bg-green-600 text-xs px-3 py-1.5 rounded-full font-bold flex items-center gap-1"
             >
               DONE <Check size={12} />
             </button>
         )}
       </div>

       {/* Canvas */}
       <div 
         className="flex-1 relative overflow-hidden bg-black flex items-center justify-center"
         ref={containerRef}
         onMouseMove={handleMove}
         onMouseUp={handleEnd}
       >
          <img 
             ref={imgRef}
             src={currentImgSrc}
             alt="Workplace"
             onLoad={handleImageLoad}
             className="max-w-full max-h-full object-contain pointer-events-none select-none"
          />
          {renderOverlay()}

          {/* Magnifier */}
          {magnifier.show && imgRef.current && (
            <div 
               className="absolute w-32 h-32 rounded-full border-4 border-white overflow-hidden bg-black z-30 pointer-events-none shadow-2xl"
               style={{ 
                   left: '50%', top: '20%', 
                   transform: 'translate(-50%, -50%)' 
               }}
            >
                <div 
                   className="w-full h-full relative"
                   style={{
                       backgroundImage: `url(${currentImgSrc})`,
                       backgroundPosition: `-${magnifier.x * 2 - 64}px -${magnifier.y * 2 - 64}px`,
                       backgroundSize: `${imgRef.current.naturalWidth * 2}px ${imgRef.current.naturalHeight * 2}px`
                   }}
                >
                    <div className="absolute inset-0 flex items-center justify-center text-red-500 opacity-70">
                        <div className="w-full h-px bg-red-500 absolute"></div>
                        <div className="h-full w-px bg-red-500 absolute"></div>
                    </div>
                </div>
            </div>
          )}
          
          {/* Detail Heatmap Info */}
          {mode === 'CALIBRATE' && edgeMap && (
             <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-full backdrop-blur-sm">
                 <Eye size={14} className="text-green-400" />
                 <span className="text-[10px] font-mono">Edge Snapping Active</span>
             </div>
          )}
       </div>

       {/* Footer */}
       <div className="p-4 bg-gray-900 border-t border-gray-800 flex justify-between">
           {mode === 'MEASURE' && (
              <button onClick={() => setMode('CALIBRATE')} className="text-xs text-gray-400 flex items-center gap-1">
                 <RotateCcw size={12} /> Re-Calibrate
              </button>
           )}
           {mode === 'MEASURE' && (
              <button onClick={handleExport} className="text-xs text-blue-400 flex items-center gap-1">
                 <Download size={12} /> Save Scan
              </button>
           )}
           {mode === 'CALIBRATE' && (
               <p className="text-[10px] text-gray-500 w-full text-center self-center">
                  Drag corners to match the {referenceObject.name}
               </p>
           )}
       </div>
    </div>
  );
};

export default PerspectiveMeasure;