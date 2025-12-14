export enum Unit {
  MM = 'mm',
  CM = 'cm',
  INCH = 'in',
  FEET = 'ft',
  METER = 'm'
}

export enum AppState {
  CAMERA = 'CAMERA',
  PREVIEW = 'PREVIEW',
  MANUAL = 'MANUAL',
  PRECISION = 'PRECISION', // New Mode
  ANALYZING = 'ANALYZING',
  RESULT = 'RESULT',
  ERROR = 'ERROR',
  HISTORY = 'HISTORY'
}

export interface ReferenceObject {
  id: string;
  name: string;
  widthMm: number; // Width in millimeters
  heightMm: number; // Height in millimeters (or diameter if circular, handled logic wise)
  description: string;
}

export interface MeasurementResult {
  lengthMm: number;
  breadthMm: number;
  depthMm?: number; // Added depth/height dimension
  distanceMm?: number; // Distance from camera to object
  areaMm2: number;
  confidence: number;
  confidenceGrid?: number[][]; // 10x10 grid of confidence scores
  reasoning: string;
}

export interface SavedMeasurement {
  id: string;
  timestamp: number;
  referenceName: string;
  result: MeasurementResult;
}

export interface Point {
  x: number;
  y: number;
}