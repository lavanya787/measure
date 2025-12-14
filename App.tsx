import React, { useState, useRef } from 'react';
import { AppState, Unit, ReferenceObject, MeasurementResult } from './types';
import { REFERENCE_OBJECTS } from './constants';
import { analyzeImage } from './services/geminiService';
import { saveMeasurement } from './services/historyService';
import { applyFilters } from './utils/imageProcessing';
import Camera from './components/Camera';
import ReferenceSelector from './components/ReferenceSelector';
import ResultCard from './components/ResultCard';
import ZoomableImage from './components/ZoomableImage';
import HistoryView from './components/HistoryView';
import ManualMeasure from './components/ManualMeasure';
import PerspectiveMeasure from './components/PerspectiveMeasure';
import ImageAdjuster from './components/ImageAdjuster';
import { useSwipe } from './hooks/useSwipe';
import { ArrowLeft, Ruler, RefreshCw, AlertCircle, Loader2, History, PencilRuler, SlidersHorizontal, Scan, Eye, EyeOff } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.CAMERA);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedReference, setSelectedReference] = useState<ReferenceObject>(REFERENCE_OBJECTS[0]);
  const [result, setResult] = useState<MeasurementResult | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<Unit>(Unit.CM);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Image Filters
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [grayscale, setGrayscale] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  
  // Result View Controls
  const [showHeatmap, setShowHeatmap] = useState(true);

  const mainRef = useRef<HTMLElement>(null);

  const handleCapture = (image: string) => {
    setCapturedImage(image);
    // Reset filters
    setBrightness(100);
    setContrast(100);
    setGrayscale(false);
    setShowFilters(false);
    setShowHeatmap(true); // Default to showing heatmap on new result
    setAppState(AppState.PREVIEW);
  };

  const handleAnalyze = async () => {
    if (!capturedImage) return;

    setAppState(AppState.ANALYZING);
    setErrorMsg(null);

    try {
      // Apply filters before sending to AI
      const processedImage = await applyFilters(capturedImage, brightness, contrast, grayscale);
      
      const analysis = await analyzeImage(processedImage, selectedReference);
      
      const area = analysis.lengthMm * analysis.breadthMm;
      
      const newResult: MeasurementResult = {
        lengthMm: analysis.lengthMm,
        breadthMm: analysis.breadthMm,
        depthMm: analysis.depthMm,
        distanceMm: analysis.distanceMm,
        areaMm2: area,
        confidence: analysis.confidence,
        confidenceGrid: analysis.confidenceGrid,
        reasoning: analysis.reasoning
      };

      setResult(newResult);
      saveMeasurement(newResult, selectedReference.name);
      setAppState(AppState.RESULT);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to analyze image. Please ensure the reference object is clearly visible and try again.");
      setAppState(AppState.ERROR);
    }
  };

  const handleManualConfirm = (manualResult: MeasurementResult) => {
    setResult(manualResult);
    saveMeasurement(manualResult, selectedReference.name + " (Manual)");
    setAppState(AppState.RESULT);
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setResult(null);
    setAppState(AppState.CAMERA);
  };

  const toggleHistory = () => {
    if (appState === AppState.HISTORY) {
      handleRetake();
    } else {
      setAppState(AppState.HISTORY);
    }
  };

  // Enable Swipe Back gesture on non-camera screens
  useSwipe(mainRef, {
    onSwipeRight: () => {
      if (appState === AppState.PREVIEW || appState === AppState.RESULT || appState === AppState.ERROR || appState === AppState.HISTORY) {
        handleRetake();
      }
    }
  });

  return (
    <div className="min-h-screen bg-black text-gray-100 font-sans flex flex-col">
      {/* Header */}
      {(appState !== AppState.MANUAL && appState !== AppState.PRECISION) && (
        <header className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-gray-800 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {appState !== AppState.CAMERA ? (
              <button onClick={handleRetake} className="mr-2 p-1 rounded-full hover:bg-gray-800 transition-colors">
                <ArrowLeft size={20} className="text-gray-300" />
              </button>
            ) : (
              <div className="w-8"></div>
            )}
            
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg">
                  <Ruler size={18} className="text-white" />
              </div>
              <h1 className="font-bold text-lg tracking-tight hidden xs:block">AI Measure</h1>
            </div>

            <button 
              onClick={toggleHistory}
              className={`p-2 rounded-full transition-all ${appState === AppState.HISTORY ? 'bg-blue-600 text-white' : 'hover:bg-gray-800 text-gray-300'}`}
              aria-label="History"
            >
              <History size={20} />
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main ref={mainRef} className={`flex-1 flex flex-col ${(appState !== AppState.MANUAL && appState !== AppState.PRECISION) ? 'pt-16 pb-6' : ''} relative overflow-hidden`}>
        
        {/* State: Camera */}
        {appState === AppState.CAMERA && (
          <div className="flex-1 relative animate-in fade-in duration-300">
            <Camera onCapture={handleCapture} />
          </div>
        )}

        {/* State: History */}
        {appState === AppState.HISTORY && (
          <div className="flex-1 relative">
            <HistoryView 
              onBack={handleRetake} 
              selectedUnit={selectedUnit} 
              onUnitChange={setSelectedUnit} 
            />
          </div>
        )}

        {/* State: Manual Measure */}
        {appState === AppState.MANUAL && capturedImage && (
          <ManualMeasure
            imageSrc={capturedImage}
            referenceObject={selectedReference}
            brightness={brightness}
            contrast={contrast}
            onConfirm={handleManualConfirm}
            onCancel={() => setAppState(AppState.PREVIEW)}
          />
        )}

        {/* State: Precision Measure (New) */}
        {appState === AppState.PRECISION && capturedImage && (
          <PerspectiveMeasure
            imageSrc={capturedImage}
            referenceObject={selectedReference}
            onConfirm={handleManualConfirm}
            onCancel={() => setAppState(AppState.PREVIEW)}
          />
        )}

        {/* State: Preview */}
        {appState === AppState.PREVIEW && capturedImage && (
          <div className="flex-1 flex flex-col px-4 animate-in fade-in zoom-in-95 duration-300 h-full md:flex-row md:gap-8 md:px-8">
            {/* Tablet Left Column: Image */}
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gray-800 mb-6 md:mb-0 max-h-[50vh] md:max-h-full md:flex-1 bg-gray-900 touch-none group">
              <ZoomableImage 
                src={capturedImage} 
                alt="Captured" 
                className="w-full h-full"
                onSwipeBack={handleRetake}
                // Apply filters visually for preview
                style={{ 
                   filter: `brightness(${brightness}%) contrast(${contrast}%) ${grayscale ? 'grayscale(100%)' : ''}` 
                }}
              />
              <div className="absolute bottom-4 right-4 z-20 pointer-events-none">
                 <button onClick={handleRetake} className="bg-black/60 text-white p-2 rounded-full hover:bg-black/80 backdrop-blur-md pointer-events-auto">
                   <RefreshCw size={16} />
                 </button>
              </div>
              
              {/* Filter Toggle */}
              <div className="absolute top-4 right-4 z-20">
                <button 
                  onClick={() => setShowFilters(!showFilters)}
                  className={`p-2 rounded-full backdrop-blur-md border transition-all ${showFilters ? 'bg-blue-600 text-white border-blue-500' : 'bg-black/40 text-white/80 border-white/10 hover:bg-black/60'}`}
                >
                  <SlidersHorizontal size={16} />
                </button>
              </div>
            </div>

            {/* Tablet Right Column: Controls */}
            <div className="flex-1 flex flex-col gap-4 md:max-w-sm">
              {showFilters && (
                 <div className="mb-2 animate-in slide-in-from-top-5 duration-200">
                   <ImageAdjuster 
                      brightness={brightness} setBrightness={setBrightness}
                      contrast={contrast} setContrast={setContrast}
                      grayscale={grayscale} setGrayscale={setGrayscale}
                   />
                 </div>
              )}

              <div className="bg-gray-900 p-5 rounded-2xl border border-gray-800 flex-1 overflow-hidden flex flex-col shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-gray-400 text-sm font-semibold uppercase tracking-wider flex-shrink-0">
                    Reference Object
                    </h3>
                </div>
                <ReferenceSelector 
                  options={REFERENCE_OBJECTS} 
                  selectedId={selectedReference.id} 
                  onSelect={setSelectedReference} 
                />
              </div>

              <div className="grid grid-cols-3 gap-3 flex-shrink-0">
                <button 
                    onClick={() => setAppState(AppState.MANUAL)}
                    className="bg-gray-800 hover:bg-gray-700 text-white font-semibold py-4 rounded-xl border border-gray-700 transition-all flex flex-col items-center justify-center gap-1"
                >
                    <PencilRuler size={18} className="text-gray-400 mb-1" />
                    <span className="text-[10px]">Manual</span>
                </button>
                <button 
                    onClick={() => setAppState(AppState.PRECISION)}
                    className="bg-gray-800 hover:bg-blue-900/40 text-blue-400 font-semibold py-4 rounded-xl border border-blue-900/50 transition-all flex flex-col items-center justify-center gap-1 relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-blue-500/10 pointer-events-none"></div>
                    <Scan size={18} className="mb-1" />
                    <span className="text-[10px]">Precision</span>
                </button>
                <button 
                    onClick={handleAnalyze}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1"
                >
                    <Ruler size={18} className="mb-1" />
                    <span className="text-[10px]">AI Auto</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* State: Analyzing */}
        {appState === AppState.ANALYZING && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-500">
            <div className="relative">
                <div className="absolute inset-0 bg-blue-500 blur-3xl opacity-20 rounded-full"></div>
                <Loader2 className="w-16 h-16 text-blue-500 animate-spin relative z-10" />
            </div>
            <h2 className="text-2xl font-bold mt-8 mb-2">Analyzing Geometry</h2>
            <p className="text-gray-400 max-w-xs">
              AI is detecting the {selectedReference.name}, estimating depth, and calculating dimensions...
            </p>
          </div>
        )}

        {/* State: Result (Updated for Tablet) */}
        {appState === AppState.RESULT && result && (
          <div className="flex-1 flex flex-col md:flex-row relative h-full animate-in slide-in-from-right duration-300">
             {/* Result Image Area - Left on Tablet */}
             <div className="h-[45vh] md:h-full md:flex-1 bg-gray-900 relative border-b md:border-b-0 md:border-r border-gray-800">
                {capturedImage && (
                  <ZoomableImage
                    src={capturedImage}
                    alt="Analyzed"
                    className="w-full h-full"
                    heatmapGrid={showHeatmap ? result.confidenceGrid : undefined}
                    style={{ 
                        filter: `brightness(${brightness}%) contrast(${contrast}%) ${grayscale ? 'grayscale(100%)' : ''}` 
                    }}
                  />
                )}
                
                {/* Heatmap Toggle */}
                {result.confidenceGrid && (
                  <button 
                     onClick={() => setShowHeatmap(!showHeatmap)}
                     className="absolute bottom-4 right-4 bg-black/70 backdrop-blur text-white px-3 py-1.5 rounded-full flex items-center gap-2 text-xs font-bold border border-white/10 z-20"
                  >
                      {showHeatmap ? (
                        <><Eye size={14} className="text-green-400" /> Heatmap On</>
                      ) : (
                        <><EyeOff size={14} className="text-gray-400" /> Heatmap Off</>
                      )}
                  </button>
                )}
             </div>

             {/* Result Details - Right on Tablet */}
             <div className="flex-1 bg-black p-4 overflow-y-auto md:max-w-md md:h-full md:border-l border-gray-800">
                <ResultCard 
                  result={result} 
                  selectedUnit={selectedUnit} 
                  onUnitChange={setSelectedUnit} 
                />
                
                <button 
                  onClick={handleRetake}
                  className="w-full mt-4 bg-gray-800 hover:bg-gray-700 text-white font-semibold py-4 rounded-xl border border-gray-700 transition-colors shadow-lg"
                >
                  Measure Another Object
                </button>
             </div>
          </div>
        )}

        {/* State: Error */}
        {appState === AppState.ERROR && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
             <div className="w-16 h-16 bg-red-900/30 rounded-full flex items-center justify-center mb-6">
                <AlertCircle className="w-8 h-8 text-red-500" />
             </div>
             <h2 className="text-xl font-bold mb-2">Analysis Failed</h2>
             <p className="text-gray-400 mb-8">{errorMsg}</p>
             <button 
                onClick={handleRetake}
                className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors"
              >
                Try Again
              </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;