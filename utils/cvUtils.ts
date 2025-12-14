// Declare global cv from opencv.js
declare const cv: any;

export const isCvLoaded = () => {
  return typeof cv !== 'undefined' && cv.Mat;
};

/**
 * Detects strong edges in the image to help with snapping.
 * Returns a Uint8Array map of edges.
 */
export const getEdgeMap = (imgElement: HTMLImageElement): Uint8Array | null => {
  if (!isCvLoaded()) return null;

  try {
    const src = cv.imread(imgElement);
    const dst = new cv.Mat();
    
    // Convert to grayscale
    cv.cvtColor(src, dst, cv.COLOR_RGBA2GRAY, 0);
    // Gaussian Blur to reduce noise
    cv.GaussianBlur(dst, dst, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);
    // Canny Edge Detection
    cv.Canny(dst, dst, 50, 150, 3, false);

    const edges = new Uint8Array(dst.data);
    const result = new Uint8Array(edges); // Copy data
    
    // Cleanup
    src.delete();
    dst.delete();

    return result;
  } catch (e) {
    console.error("OpenCV Edge Detection Error", e);
    return null;
  }
};

/**
 * Snaps a point to the nearest strong edge within a radius.
 */
export const snapToEdge = (
  x: number, 
  y: number, 
  width: number, 
  edgeMap: Uint8Array, 
  radius: number = 20
): { x: number, y: number } | null => {
  if (!edgeMap) return null;

  let bestX = x;
  let bestY = y;
  let found = false;

  // Search spiral or simple box
  for (let r = 0; r <= radius; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        // Only check perimeter of current radius box optimization
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;

        const checkX = Math.floor(x + dx);
        const checkY = Math.floor(y + dy);
        
        // Boundary check
        if (checkX < 0 || checkX >= width || checkY < 0 || checkY >= (edgeMap.length / width)) continue;

        const index = checkY * width + checkX;
        if (edgeMap[index] === 255) { // Strong edge
          return { x: checkX, y: checkY };
        }
      }
    }
  }

  return null;
};

/**
 * Performs perspective warping based on 4 source points.
 * Returns a data URL of the warped image.
 */
export const warpPerspective = (
    imgElement: HTMLImageElement,
    srcPoints: {x: number, y: number}[],
    targetWidth: number,
    targetHeight: number
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!isCvLoaded()) return reject("OpenCV not loaded");
  
      try {
        const src = cv.imread(imgElement);
        const dst = new cv.Mat();
        
        // Define source points (User selected corners)
        // Order: Top-Left, Top-Right, Bottom-Right, Bottom-Left
        const srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
            srcPoints[0].x, srcPoints[0].y,
            srcPoints[1].x, srcPoints[1].y,
            srcPoints[2].x, srcPoints[2].y,
            srcPoints[3].x, srcPoints[3].y
        ]);
  
        // Define destination points (Rectangular flat view)
        const dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
            0, 0,
            targetWidth, 0,
            targetWidth, targetHeight,
            0, targetHeight
        ]);
  
        // Get transformation matrix
        const M = cv.getPerspectiveTransform(srcTri, dstTri);
        
        // Apply warp
        const dsize = new cv.Size(targetWidth, targetHeight);
        cv.warpPerspective(src, dst, M, dsize, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar());
  
        // Output to canvas to get data URL
        const canvas = document.createElement('canvas');
        cv.imshow(canvas, dst);
        
        resolve(canvas.toDataURL());
  
        // Cleanup
        src.delete();
        dst.delete();
        srcTri.delete();
        dstTri.delete();
        M.delete();
      } catch (e) {
        reject(e);
      }
    });
  };