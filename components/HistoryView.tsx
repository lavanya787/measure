import React, { useEffect, useState } from 'react';
import { SavedMeasurement, Unit } from '../types';
import { getHistory, deleteMeasurement } from '../services/historyService';
import { CONVERSION_FACTORS, UNIT_LABELS } from '../constants';
import { Trash2, Calendar, Ruler, ArrowRight, Clock, Box } from 'lucide-react';

interface HistoryViewProps {
  onBack: () => void;
  selectedUnit: Unit;
  onUnitChange: (unit: Unit) => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ onBack, selectedUnit, onUnitChange }) => {
  const [history, setHistory] = useState<SavedMeasurement[]>([]);

  useEffect(() => {
    setHistory(getHistory());
  }, []);

  const handleDelete = (id: string) => {
    const updated = deleteMeasurement(id);
    setHistory(updated);
  };

  const formatDate = (timestamp: number) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    }).format(new Date(timestamp));
  };

  const convert = (mm: number) => {
    return (mm * CONVERSION_FACTORS[selectedUnit]).toFixed(2);
  };

  const unitLabel = UNIT_LABELS[selectedUnit];

  return (
    <div className="flex flex-col h-full bg-black text-gray-100 animate-in slide-in-from-right duration-300">
      <div className="p-4 border-b border-gray-800 bg-gray-900/50 sticky top-0 z-10 backdrop-blur-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Clock className="text-blue-500" />
            History
          </h2>
          <div className="flex bg-gray-800 rounded-lg p-1">
            {Object.values(Unit).map((unit) => (
              <button
                key={unit}
                onClick={() => onUnitChange(unit)}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                  selectedUnit === unit
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {UNIT_LABELS[unit].toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <Clock size={48} className="mb-4 opacity-20" />
            <p>No saved measurements yet.</p>
          </div>
        ) : (
          history.map((item) => {
             const hasDepth = item.result.depthMm && item.result.depthMm > 0;
             return (
            <div 
              key={item.id} 
              className="bg-gray-900 border border-gray-800 rounded-xl p-4 shadow-sm relative group"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Calendar size={12} />
                  <span>{formatDate(item.timestamp)}</span>
                </div>
                <button 
                  onClick={() => handleDelete(item.id)}
                  className="p-2 text-gray-600 hover:text-red-400 hover:bg-red-900/20 rounded-full transition-colors"
                  aria-label="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mb-3">
                <span className="text-xs font-semibold text-blue-400 bg-blue-900/20 px-2 py-1 rounded border border-blue-900/30">
                  Ref: {item.referenceName}
                </span>
              </div>

              <div className={`grid gap-3 bg-black/40 p-3 rounded-lg border border-gray-800/50 ${hasDepth ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <div>
                    <p className="text-[10px] uppercase text-gray-500 tracking-wider">Length</p>
                    <p className="text-lg font-bold text-white">
                        {convert(item.result.lengthMm)} <span className="text-xs font-normal text-gray-400">{unitLabel}</span>
                    </p>
                </div>
                <div>
                    <p className="text-[10px] uppercase text-gray-500 tracking-wider">Breadth</p>
                    <p className="text-lg font-bold text-white">
                        {convert(item.result.breadthMm)} <span className="text-xs font-normal text-gray-400">{unitLabel}</span>
                    </p>
                </div>
                {hasDepth && (
                  <div>
                    <p className="text-[10px] uppercase text-gray-500 tracking-wider flex items-center gap-1">
                       <Box size={10} /> Depth
                    </p>
                    <p className="text-lg font-bold text-yellow-400">
                        {convert(item.result.depthMm!)} <span className="text-xs font-normal text-gray-400">{unitLabel}</span>
                    </p>
                  </div>
                )}
              </div>
              
              <div className="mt-3 flex items-start gap-2">
                 <div className="mt-0.5 min-w-[12px]">
                   <ArrowRight size={12} className="text-gray-600" />
                 </div>
                 <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                   {item.result.reasoning}
                 </p>
              </div>
            </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default HistoryView;