import React from 'react';
import { ReferenceObject } from '../types';
import { Check } from 'lucide-react';

interface ReferenceSelectorProps {
  options: ReferenceObject[];
  selectedId: string;
  onSelect: (ref: ReferenceObject) => void;
}

const ReferenceSelector: React.FC<ReferenceSelectorProps> = ({ options, selectedId, onSelect }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto">
      {options.map((option) => (
        <button
          key={option.id}
          onClick={() => onSelect(option)}
          className={`flex items-start p-3 rounded-lg border text-left transition-all ${
            selectedId === option.id
              ? 'bg-blue-600/20 border-blue-500 text-white'
              : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <div className="flex-1">
            <h4 className="font-semibold text-sm">{option.name}</h4>
            <p className="text-xs text-gray-400 mt-1">{option.description}</p>
            <p className="text-xs text-blue-400 mt-1 font-mono">
              {option.widthMm} x {option.heightMm} mm
            </p>
          </div>
          {selectedId === option.id && (
            <div className="bg-blue-500 rounded-full p-1 mt-1">
              <Check size={12} className="text-white" />
            </div>
          )}
        </button>
      ))}
    </div>
  );
};

export default ReferenceSelector;
