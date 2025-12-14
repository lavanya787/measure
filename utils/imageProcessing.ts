/**
 * Applies brightness, contrast, and grayscale filters to a base64 image string.
 * Returns a new base64 string.
 */
export const applyFilters = (src: string, brightness: number, contrast: number, grayscale: boolean = false): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }
      
      // Apply CSS-style filters
      let filterString = `brightness(${brightness}%) contrast(${contrast}%)`;
      if (grayscale) {
        filterString += ' grayscale(100%)';
      }
      ctx.filter = filterString;
      
      // Draw image with filters
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      // Return processed image at high quality
      resolve(canvas.toDataURL('image/jpeg', 0.95));
    };
    img.onerror = (e) => reject(new Error('Failed to load image for processing'));
    img.src = src;
  });
};