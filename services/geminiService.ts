import { ReferenceObject } from "../types";

export interface AnalysisResponse {
  lengthMm: number;
  breadthMm: number;
  depthMm?: number;
  distanceMm?: number;
  confidence: number;
  confidenceGrid?: number[][];
  reasoning: string;
}

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generates a synthetic 10x10 heatmap grid.
 * Creates higher confidence values near the center of the image.
 */
const generateMockHeatmap = (): number[][] => {
  const grid: number[][] = [];
  const size = 10;
  const center = size / 2;
  
  for (let y = 0; y < size; y++) {
    const row: number[] = [];
    for (let x = 0; x < size; x++) {
      // Calculate distance from center (0 to ~7)
      const dist = Math.sqrt(Math.pow(x - center, 2) + Math.pow(y - center, 2));
      
      // Higher confidence (85-99) in center, lower (10-40) at edges
      // Randomized slightly for realism
      let val = Math.max(10, 100 - (dist * 15)); 
      val = val - (Math.random() * 15); // Add noise
      
      row.push(Math.floor(val));
    }
    grid.push(row);
  }
  return grid;
};

export const analyzeImage = async (
  base64Image: string,
  referenceObject: ReferenceObject
): Promise<AnalysisResponse> => {
  console.log("MOCK MODE: Analyzing image locally...");
  
  // Simulate API latency
  await delay(2000);

  // Generate plausible random dimensions relative to the reference object
  // Assume the target is roughly 0.5x to 1.8x the size of the reference
  const ratioL = 0.8 + Math.random(); 
  const ratioB = 0.5 + Math.random() * 0.5;
  
  const estimatedLength = referenceObject.widthMm * ratioL;
  const estimatedBreadth = referenceObject.widthMm * ratioB;
  const estimatedDepth = Math.random() > 0.5 ? 15 + Math.random() * 50 : 0; // Random depth
  
  return {
    lengthMm: estimatedLength,
    breadthMm: estimatedBreadth,
    depthMm: estimatedDepth,
    distanceMm: 450 + (Math.random() * 100), // Random distance ~450-550mm
    confidence: 85 + (Math.random() * 10), // High confidence
    confidenceGrid: generateMockHeatmap(),
    reasoning: `(OFFLINE MODE) Identified ${referenceObject.name}. Calculated dimensions based on pixel density comparison relative to the reference object using simulated computer vision logic.`
  };
};

export const detectReferenceBox = async (
  base64Image: string,
  referenceName: string
): Promise<BoundingBox | null> => {
  console.log("MOCK MODE: Detecting reference box...");
  
  await delay(1000);

  // Return a static box in the center-left of the screen
  // This allows the Perspective Measure mode to function for testing
  return {
    ymin: 30, // 30% down
    xmin: 20, // 20% from left
    ymax: 70, // 70% down
    xmax: 50, // 50% from left
  };
};