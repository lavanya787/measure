import { SavedMeasurement, MeasurementResult } from '../types';

const STORAGE_KEY = 'ai_measure_history_v1';

export const saveMeasurement = (result: MeasurementResult, referenceName: string): SavedMeasurement => {
  const newEntry: SavedMeasurement = {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    referenceName,
    result
  };

  try {
    const existingHistory = getHistory();
    const updatedHistory = [newEntry, ...existingHistory];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
  } catch (error) {
    console.error("Failed to save measurement to history:", error);
  }

  return newEntry;
};

export const getHistory = (): SavedMeasurement[] => {
  try {
    const json = localStorage.getItem(STORAGE_KEY);
    if (!json) return [];
    return JSON.parse(json) as SavedMeasurement[];
  } catch (error) {
    console.error("Failed to parse history:", error);
    return [];
  }
};

export const deleteMeasurement = (id: string): SavedMeasurement[] => {
  try {
    const history = getHistory();
    const updatedHistory = history.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
    return updatedHistory;
  } catch (error) {
    console.error("Failed to delete measurement:", error);
    return [];
  }
};

export const clearHistory = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};
