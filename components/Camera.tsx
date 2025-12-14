import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Info, RefreshCw, Grid, Move3d, Zap, ZapOff, ZoomIn } from 'lucide-react';

interface ExtendedMediaTrackCapabilities extends MediaTrackCapabilities {
  zoom?: {
    min: number;
    max: number;
    step: number;
  };
  torch?: boolean;
}

interface CameraProps {
  onCapture: (imageData: string) => void;
}

const Camera: React.FC<CameraProps> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<{title: string, message: string} | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Camera Features State
  const [showLevel, setShowLevel] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [capabilities, setCapabilities] = useState<ExtendedMediaTrackCapabilities | null>(null);
  
  // Orientation state
  const [tiltX, setTiltX] = useState(0); 
  const [tiltY, setTiltY] = useState(0); 
  const [isLevel, setIsLevel] = useState(false);

  const startCamera = useCallback(async () => {
    setError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 3840 }, 
          height: { ideal: 2160 },
          // Request continuous focus if available
          advanced: [{ focusMode: 'continuous' } as any] 
        }
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Get Capabilities (Zoom, Torch)
      const track = stream.getVideoTracks()[0];
      if (track.getCapabilities) {
        setCapabilities(track.getCapabilities() as ExtendedMediaTrackCapabilities);
      }

    } catch (err: any) {
      console.error("Camera access error:", err);
      setError({ 
        title: "Camera Access Failed", 
        message: "Could not access camera. Please check permissions." 
      });
    }
  }, []);

  useEffect(() => {
    startCamera();

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const gamma = event.gamma || 0; 
      const beta = event.beta || 0;
      
      // Calculate deviation from vertical (90 degrees) for generic wall measurement
      const deviationX = gamma; 
      const deviationY = beta - 90; 
      
      setTiltX(deviationX);
      setTiltY(deviationY);
      const isBalanced = Math.abs(deviationX) < 3 && Math.abs(deviationY) < 3;
      setIsLevel(isBalanced);
    };

    window.addEventListener('deviceorientation', handleOrientation);

    return () => {
      if (streamRef.current) {
        const track = streamRef.current.getVideoTracks()[0];
        if (track && torchOn) {
            track.applyConstraints({ advanced: [{ torch: false } as any] }).catch(() => {});
        }
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [startCamera]);

  // Handle Zoom
  const handleZoomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setZoom(value);
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track && capabilities?.zoom) {
        track.applyConstraints({ advanced: [{ zoom: value } as any] }).catch(console.error);
      }
    }
  };

  // Handle Torch
  const toggleTorch = () => {
    if (streamRef.current && capabilities?.torch) {
      const track = streamRef.current.getVideoTracks()[0];
      const newStatus = !torchOn;
      track.applyConstraints({ advanced: [{ torch: newStatus } as any] })
        .then(() => setTorchOn(newStatus))
        .catch(console.error);
    }
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 1.0);
        onCapture(imageData);
      }
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-6 text-center">
        <Info className="w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-xl font-bold mb-2">{error.title}</h3>
        <p className="text-gray-400 max-w-xs mx-auto mb-6">{error.message}</p>
        <button onClick={startCamera} className="px-6 py-3 bg-blue-600 rounded-full">
          <RefreshCw size={18} className="mr-2 inline" /> Try Again
        </button>
      </div>
    );
  }

  const hasZoom = capabilities && 'zoom' in capabilities;
  const hasTorch = capabilities && 'torch' in capabilities;

  return (
    <div className="relative w-full h-full bg-black overflow-hidden flex flex-col">
      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />

      {/* Grid Overlay (Subtle) */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
         <div className="w-full h-full" style={{ 
             backgroundImage: 'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
             backgroundSize: '33.3% 33.3%'
         }}></div>
      </div>

      {/* Level Indicator */}
      {showLevel && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none opacity-80">
           <div className={`w-64 h-64 rounded-full border border-dashed transition-colors duration-300 flex items-center justify-center ${isLevel ? 'border-green-400' : 'border-white/30'}`}>
              <div 
                 className={`absolute w-3 h-3 rounded-full shadow-sm transition-all duration-300 ${isLevel ? 'bg-green-400 scale-125' : 'bg-white'}`}
                 style={{ transform: `translate(${tiltX * 2}px, ${tiltY * 2}px)` }}
              />
           </div>
           {isLevel && <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 text-green-400 text-xs font-bold tracking-widest">PERFECTLY LEVEL</div>}
        </div>
      )}

      {/* Side Controls (Torch & Grid) */}
      <div className="absolute top-6 right-4 flex flex-col gap-4 z-30">
         {hasTorch && (
             <button 
                onClick={toggleTorch} 
                className={`p-3 rounded-full backdrop-blur-md shadow-lg border transition-all ${torchOn ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500' : 'bg-black/40 text-white border-white/10'}`}
             >
                {torchOn ? <Zap size={20} fill="currentColor"/> : <ZapOff size={20} />}
             </button>
         )}
         <button 
            onClick={() => setShowLevel(!showLevel)} 
            className={`p-3 rounded-full backdrop-blur-md shadow-lg border transition-all ${showLevel ? 'bg-blue-500/20 text-blue-400 border-blue-500' : 'bg-black/40 text-white border-white/10'}`}
         >
             {showLevel ? <Move3d size={20} /> : <Grid size={20} />}
         </button>
      </div>

      {/* Bottom Controls Area */}
      <div className="absolute bottom-0 left-0 right-0 px-6 pb-12 pt-16 bg-gradient-to-t from-black via-black/90 to-transparent flex flex-col gap-6 z-30">
        
        {/* Zoom Slider */}
        {hasZoom && capabilities?.zoom && (
            <div className="flex items-center gap-3 w-full max-w-xs mx-auto bg-black/40 backdrop-blur rounded-full px-4 py-2 border border-white/10">
                <ZoomIn size={16} className="text-gray-400" />
                <input 
                    type="range" 
                    min={capabilities.zoom.min} 
                    max={capabilities.zoom.max} 
                    step={capabilities.zoom.step} 
                    value={zoom}
                    onChange={handleZoomChange}
                    className="flex-1 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-white"
                />
                <span className="text-xs font-mono text-gray-300 w-8 text-right">{zoom.toFixed(1)}x</span>
            </div>
        )}

        {/* Capture Button */}
        <div className="flex justify-center items-center">
             <button
                onClick={handleCapture}
                className="w-20 h-20 rounded-full border-[5px] border-white/30 bg-white/10 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 active:scale-95 transition-all shadow-2xl relative"
                aria-label="Capture Photo"
              >
                <div className="w-16 h-16 bg-white rounded-full shadow-inner transform transition-transform group-active:scale-90"></div>
              </button>
        </div>
      </div>
    </div>
  );
};

export default Camera;