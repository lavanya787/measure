import { ReferenceObject, Unit } from './types';

export const REFERENCE_OBJECTS: ReferenceObject[] = [
  // Common Personal Items
  {
    id: 'credit_card',
    name: 'Credit Card / ID Card',
    widthMm: 85.60,
    heightMm: 53.98,
    description: 'Standard banking card size'
  },
  {
    id: 'dollar_bill',
    name: 'US Dollar Bill',
    widthMm: 156,
    heightMm: 66.3,
    description: 'Standard US currency note'
  },
  
  // Standard Paper Sizes
  {
    id: 'a4_paper',
    name: 'A4 Paper Sheet',
    widthMm: 210,
    heightMm: 297,
    description: 'Standard international paper'
  },
  {
    id: 'us_letter',
    name: 'US Letter Paper',
    widthMm: 215.9,
    heightMm: 279.4,
    description: 'Standard US office paper'
  },

  // Measurement Tools
  {
    id: 'tape_measure_10cm',
    name: 'Ruler / Tape (10cm)',
    widthMm: 100,
    heightMm: 25, 
    description: '10cm visible marking'
  },
  {
    id: 'tape_measure_1ft',
    name: 'Ruler / Tape (1 ft)',
    widthMm: 304.8,
    heightMm: 25,
    description: '12 inch visible marking'
  },

  // Architectural / Larger References
  {
    id: 'standard_door',
    name: 'Standard Door Width',
    widthMm: 914.4,
    heightMm: 2032,
    description: 'Typical commercial door (36")'
  },
  {
    id: 'standard_brick',
    name: 'Standard Brick',
    widthMm: 203, 
    heightMm: 57,
    description: 'Standard modular brick length'
  },

  // Custom
  {
    id: 'custom',
    name: 'Custom Calibration',
    widthMm: 100, 
    heightMm: 100,
    description: 'Manually enter a known length'
  }
];

export const CONVERSION_FACTORS: Record<Unit, number> = {
  [Unit.MM]: 1,
  [Unit.CM]: 0.1,
  [Unit.INCH]: 0.0393701,
  [Unit.FEET]: 0.00328084,
  [Unit.METER]: 0.001
};

export const UNIT_LABELS: Record<Unit, string> = {
  [Unit.MM]: 'mm',
  [Unit.CM]: 'cm',
  [Unit.INCH]: 'in',
  [Unit.FEET]: 'ft',
  [Unit.METER]: 'm'
};