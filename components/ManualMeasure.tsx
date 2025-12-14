import React, { useState, useRef, useEffect } from 'react';
import { ReferenceObject, MeasurementResult } from '../types';
import { Check, X, Ruler, MoveHorizontal, MoveVertical, Box, ArrowRight } from 'lucide-react';

interface Point {
  x: number;
  y: number;
}

interface Line {
  start: Point;
  end: Point;
}

interface ManualMeasureProps {
  imageSrc: string;
  referenceObject: ReferenceObject;
  brightness: number;
  contrast: number;
  onConfirm: (result: MeasurementResult) => void;
  onCancel: () => void;
}

type ToolType = 'REF' | 'LEN' | 'BRE' | 'DEP';

const ManualMeasure: React.FC<ManualMeasureProps> = ({ 
  imageSrc, 
  referenceObject, 
  brightness,
  contrast,
  onConfirm, 
  onCancel 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeTool, setActiveTool] = useState<ToolType>('REF');
  const [lines, setLines] = useState<Record<ToolType, Line | null>>({
    REF: null,
    LEN: null,
    BRE: null,
    DEP: null
  });
  const [isDrawing, setIsDrawing] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Helper to calculate distance between two points
  const getDistance = (p1: Point, p2: Point) => Math.hypot(p2.x - p1.x, p2.y - p1.y);

  // Helper to get coordinates relative to container
  const getCoords = (e: React.MouseEvent | React.TouchEvent): Point => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    
    // Need to map visual coords back to intrinsic image resolution if image is scaled
    // But since we are drawing on the container, we can just work in container coords space 
    // IF the image fills the container. 
    // However, the image might have object-fit: contain.
    // For manual measurement, working in visual screen pixels is fine as long as everything is consistent.
    // But for Distance Estimation, we need image width context.
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault(); // Prevent scrolling
    const coords = getCoords(e);
    setIsDrawing(true);
    setLines(prev => ({
      ...prev,
      [activeTool]: { start: coords, end: coords }
    }));
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const coords = getCoords(e);
    setLines(prev => ({
      ...prev,
      [activeTool]: { ...prev[activeTool]!, end: coords }
    }));
  };

  const handleEnd = () => {
    setIsDrawing(false);
  };

  // Calculate pixel-to-mm ratio
  const getScale = () => {
    const refLine = lines.REF;
    if (!refLine) return 0;
    const pixelDist = getDistance(refLine.start, refLine.end);
    if (pixelDist === 0) return 0;
    // We assume user draws along the defined 'widthMm' of the reference object
    return referenceObject.widthMm / pixelDist;
  };

  const scale = getScale();

  const calculateMm = (line: Line | null) => {
    if (!line || scale === 0) return 0;
    return getDistance(line.start, line.end) * scale;
  };

  /**
   * Estimates distance from camera to object using Pinhole Camera Model.
   * D = (F * RealWidth) / SensorWidth
   * But using pixels: D = (F_pixels * RealWidth) / PixelWidth
   * We estimate F_pixels assuming a horizontal FOV of ~65 degrees for standard phone cameras.
   * F_pixels = (ImageWidth / 2) / tan(FOV / 2)
   */
  const calculateCameraDistance = () => {
    if (!lines.REF || !containerRef.current) return 0;
    
    // Width of the reference object in pixels as drawn by user
    const refPixelWidth = getDistance(lines.REF.start, lines.REF.end);
    
    // Width of the "image plane" (the container in this context)
    const imageWidthPx = containerRef.current.clientWidth;
    
    // Assume Horizontal Field of View (FOV) = 65 degrees
    const fovRad = 65 * (Math.PI / 180);
    const focalLengthPx = (imageWidthPx / 2) / Math.tan(fovRad / 2);
    
    // Distance = (RealWidth * FocalLengthPx) / ObjectWidthPx
    const distanceMm = (referenceObject.widthMm * focalLengthPx) / refPixelWidth;
    
    return distanceMm;
  };

  const handleDone = () => {
    const lenMm = calculateMm(lines.LEN);
    const breMm = calculateMm(lines.BRE);
    const depMm = calculateMm(lines.DEP);
    const distMm = calculateCameraDistance();

    const result: MeasurementResult = {
      lengthMm: lenMm,
      breadthMm: breMm,
      depthMm: depMm,
      distanceMm: distMm,
      areaMm2: lenMm * breMm,
      confidence: 100,
      reasoning: "Manual measurement by user."
    };
    onConfirm(result);
  };

  const tools: { id: ToolType; label: string; icon: React.ReactNode; color: string }[] = [
    { id: 'REF', label: 'Reference', icon: <Ruler size={16} />, color: '#fbbf24' }, // Yellow
    { id: 'LEN', label: 'Length', icon: <MoveVertical size={16} />, color: '#60a5fa' }, // Blue
    { id: 'BRE', label: 'Breadth', icon: <MoveHorizontal size={16} />, color: '#4ade80' }, // Green
    { id: 'DEP', label: 'Depth', icon: <Box size={16} />, color: '#f87171' }, // Red
  ];

  return (
    <div className="flex flex-col h-full bg-black animate-in fade-in duration-300">
      {/* Top Bar */}
      <div className="flex items-center justify-between p-4 bg-gray-900 border-b border-gray-800">
        <button onClick={onCancel} className="p-2 text-gray-400 hover:text-white">
          <X size={24} />
        </button>
        <div className="text-center">
            <h3 className="font-bold text-white">Manual Measure</h3>
            <p className="text-[10px] text-gray-400">Draw lines to measure</p>
        </div>
        <button 
          onClick={handleDone} 
          disabled={!lines.REF || !lines.LEN}
          className={`px-4 py-2 rounded-full font-bold text-sm flex items-center gap-2 ${(!lines.REF || !lines.LEN) ? 'bg-gray-800 text-gray-500' : 'bg-blue-600 text-white'}`}
        >
          Done <Check size={16} />
        </button>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 relative overflow-hidden bg-black flex items-center justify-center touch-none">
        <div 
            ref={containerRef}
            className="relative shadow-2xl"
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
        >
            <img 
                ref={imgRef}
                src={imageSrc} 
                alt="Workplace" 
                className="max-h-[60vh] max-w-full object-contain pointer-events-none select-none"
                style={{ filter: `brightness(${brightness}%) contrast(${contrast}%)` }}
            />
            
            {/* SVG Overlay for Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {(Object.entries(lines) as [ToolType, Line | null][]).map(([type, line]) => {
                    if (!line) return null;
                    const tool = tools.find(t => t.id === type)!;
                    const isRef = type === 'REF';
                    const length = isRef ? referenceObject.widthMm : calculateMm(line);
                    
                    return (
                        <g key={type}>
                            {/* The Line */}
                            <line 
                                x1={line.start.x} y1={line.start.y} 
                                x2={line.end.x} y2={line.end.y} 
                                stroke={tool.color} 
                                strokeWidth="3"
                                strokeLinecap="round"
                                className="drop-shadow-md"
                            />
                            {/* Endpoints */}
                            <circle cx={line.start.x} cy={line.start.y} r="5" fill={tool.color} stroke="white" strokeWidth="2" />
                            <circle cx={line.end.x} cy={line.end.y} r="5" fill={tool.color} stroke="white" strokeWidth="2" />
                            
                            {/* Label */}
                            <g transform={`translate(${(line.start.x + line.end.x)/2}, ${(line.start.y + line.end.y)/2 - 10})`}>
                                <rect x="-30" y="-12" width="60" height="16" rx="4" fill="rgba(0,0,0,0.7)" />
                                <text 
                                    x="0" y="0" 
                                    textAnchor="middle" 
                                    dominantBaseline="central" 
                                    fill="white" 
                                    fontSize="10" 
                                    fontWeight="bold"
                                >
                                    {isRef ? `Ref: ${referenceObject.widthMm}mm` : `${length.toFixed(0)} mm`}
                                </text>
                            </g>
                        </g>
                    );
                })}
            </svg>
        </div>
        
        {/* Floating Instruction */}
        {!lines.REF && (
            <div className="absolute top-4 bg-black/70 backdrop-blur text-yellow-400 px-4 py-2 rounded-lg text-sm border border-yellow-500/30 animate-pulse">
                Draw line along the <b>Width</b> of the {referenceObject.name} ({referenceObject.widthMm}mm)
            </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="p-4 bg-gray-900 border-t border-gray-800 pb-8">
        <div className="grid grid-cols-4 gap-2">
            {tools.map((tool) => (
                <button
                    key={tool.id}
                    onClick={() => setActiveTool(tool.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all ${
                        activeTool === tool.id 
                        ? 'bg-gray-800 border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.2)]' 
                        : 'bg-gray-800/50 border border-transparent text-gray-500 hover:bg-gray-800'
                    }`}
                >
                    <div style={{ color: activeTool === tool.id ? tool.color : 'inherit' }} className="mb-1">
                        {tool.icon}
                    </div>
                    <span className={`text-[10px] font-medium ${activeTool === tool.id ? 'text-white' : ''}`}>
                        {tool.label}
                    </span>
                </button>
            ))}
        </div>
        <div className="mt-4 flex justify-between px-2">
             <div className="text-xs text-gray-500">
                1. Set Reference <ArrowRight className="inline mx-1" size={10}/> 2. Draw Dimensions
             </div>
             {scale > 0 && <div className="text-xs text-green-400 font-mono">Scale Active</div>}
        </div>
      </div>
    </div>
  );
};

export default ManualMeasure;