import React from 'react';
import { Sun, Contrast, FileText } from 'lucide-react';

interface ImageAdjusterProps {
  brightness: number;
  setBrightness: (val: number) => void;
  contrast: number;
  setContrast: (val: number) => void;
  grayscale: boolean;
  setGrayscale: (val: boolean) => void;
}

const ImageAdjuster: React.FC<ImageAdjusterProps> = ({ 
  brightness, 
  setBrightness, 
  contrast, 
  setContrast,
  grayscale,
  setGrayscale
}) => {
  return (
    <div className="bg-gray-900/80 backdrop-blur-sm p-4 rounded-xl border border-gray-800 space-y-4">
      
      {/* Document Mode Toggle */}
      <button 
        onClick={() => setGrayscale(!grayscale)}
        className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
          grayscale 
            ? 'bg-blue-600/20 border-blue-500 text-blue-300' 
            : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'
        }`}
      >
        <div className="flex items-center gap-2 text-sm font-medium">
          <FileText size={16} />
          Document Mode (B&W)
        </div>
        <div className={`w-10 h-5 rounded-full relative transition-colors ${grayscale ? 'bg-blue-500' : 'bg-gray-600'}`}>
           <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${grayscale ? 'left-6' : 'left-1'}`} />
        </div>
      </button>

      <div className="space-y-2">
        <div className="flex justify-between text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <Sun size={14} /> Brightness
          </div>
          <span>{brightness}%</span>
        </div>
        <input
          type="range"
          min="50"
          max="150"
          value={brightness}
          onChange={(e) => setBrightness(Number(e.target.value))}
          className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <Contrast size={14} /> Contrast
          </div>
          <span>{contrast}%</span>
        </div>
        <input
          type="range"
          min="50"
          max="150"
          value={contrast}
          onChange={(e) => setContrast(Number(e.target.value))}
          className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
      </div>
    </div>
  );
};

export default ImageAdjuster;