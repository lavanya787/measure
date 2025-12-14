import React from 'react';
import { MeasurementResult, Unit } from '../types';
import { CONVERSION_FACTORS, UNIT_LABELS } from '../constants';
import { Share2, Box, ScanLine, Ruler, MousePointer2 } from 'lucide-react';

interface ResultCardProps {
  result: MeasurementResult;
  selectedUnit: Unit;
  onUnitChange: (unit: Unit) => void;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, selectedUnit, onUnitChange }) => {
  const factor = CONVERSION_FACTORS[selectedUnit];
  const label = UNIT_LABELS[selectedUnit];

  const length = (result.lengthMm * factor).toFixed(2);
  const breadth = (result.breadthMm * factor).toFixed(2);
  const area = (result.areaMm2 * factor * factor).toFixed(2);
  
  const hasDistance = result.distanceMm && result.distanceMm > 0;
  const distance = hasDistance ? (result.distanceMm! * factor).toFixed(2) : '--';

  const handleShare = () => {
    const text = `Measurement Result:\nArea: ${area} sq ${label}\nDimensions: ${length} x ${breadth} ${label}\nDistance from device: ${distance} ${label}`;
    if (navigator.share) {
      navigator.share({ title: 'Measurement Data', text: text }).catch(console.error);
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-3xl p-6 shadow-2xl w-full max-w-md mx-auto flex flex-col gap-6">
      {/* Header with Unit Selector */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
           Measurement Analysis
        </h2>
        <div className="flex bg-gray-800 rounded-lg p-1 border border-gray-700">
          {Object.values(Unit).map((unit) => (
            <button
              key={unit}
              onClick={() => onUnitChange(unit)}
              className={`px-2 py-1.5 rounded text-[10px] font-bold transition-all ${
                selectedUnit === unit
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {UNIT_LABELS[unit].toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Main Metric: Area */}
      <div className="bg-gradient-to-br from-blue-900/40 to-gray-900 p-6 rounded-2xl border border-blue-500/20 relative overflow-hidden">
          <div className="absolute -right-6 -top-6 text-blue-500/10 rotate-12">
              <ScanLine size={100} />
          </div>
          <p className="text-blue-400 text-xs font-bold uppercase tracking-widest mb-1">Calculated Area</p>
          <div className="flex items-baseline gap-2 relative z-10">
            <span className="text-5xl font-black text-white tracking-tight">{area}</span>
            <span className="text-lg font-medium text-gray-400">sq {label}</span>
          </div>
      </div>

      {/* Dimensions & Distance Grid */}
      <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-800/40 p-4 rounded-2xl border border-gray-700">
              <p className="text-gray-400 text-[10px] uppercase font-bold mb-2 flex items-center gap-1.5">
                  <Ruler size={14} className="text-gray-500" /> Dimensions
              </p>
              <div className="text-xl font-bold text-white">
                  {length} <span className="text-gray-500 font-normal text-sm">x</span> {breadth}
              </div>
              <span className="text-xs text-gray-500 mt-1 block">{label}</span>
          </div>

          <div className="bg-gray-800/40 p-4 rounded-2xl border border-gray-700">
              <p className="text-gray-400 text-[10px] uppercase font-bold mb-2 flex items-center gap-1.5">
                  <MousePointer2 size={14} className="text-gray-500" /> Device Distance
              </p>
              <div className="text-2xl font-bold text-blue-400">
                  {distance}
              </div>
              <span className="text-xs text-gray-500 mt-1 block">{label} away</span>
          </div>
      </div>

      {/* AI Reasoning */}
      <div className="bg-black/30 p-4 rounded-xl border border-white/5">
        <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] text-gray-500 font-mono uppercase">Confidence</span>
            <div className="flex items-center gap-2">
                <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500" style={{ width: `${result.confidence}%` }} />
                </div>
                <span className="text-xs font-bold text-gray-300">{Math.round(result.confidence)}%</span>
            </div>
        </div>
        <p className="text-xs text-gray-400 leading-relaxed border-l-2 border-blue-500/30 pl-3">
          {result.reasoning}
        </p>
      </div>

      <button 
        onClick={handleShare}
        className="w-full py-4 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 shadow-lg"
      >
        <Share2 size={18} /> Share Results
      </button>
    </div>
  );
};

export default ResultCard;