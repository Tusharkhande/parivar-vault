import React, { createContext, useContext, useState, useCallback, useRef, useReducer } from 'react';
import { Vibration } from 'react-native';

export const SelectionModeContext = createContext();
export const SelectionStateContext = createContext();

export const SelectionProvider = ({ children }) => {
  // --- Mode Context State ---
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  
  // --- State Context State ---
  const selectedIdsRef = useRef(new Set());
  const [, forceUpdate] = useReducer(x => x + 1, 0);
  const lastTap = useRef(0);

  const enterSelectionMode = useCallback((firstDocId) => {
    setIsSelectionMode(true);
    selectedIdsRef.current = new Set([firstDocId]);
    forceUpdate();
    Vibration.vibrate(50);
  }, []);

  const exitSelectionMode = useCallback(() => {
    setIsSelectionMode(false);
    selectedIdsRef.current = new Set();
    forceUpdate();
  }, []);

  const toggleSelection = useCallback((docId) => {
    const now = Date.now();
    if (now - lastTap.current < 50) return; // 50ms debounce
    lastTap.current = now;

    if (selectedIdsRef.current.has(docId)) {
      selectedIdsRef.current.delete(docId);
    } else {
      selectedIdsRef.current.add(docId);
    }
    forceUpdate();
  }, []);

  const selectAll = useCallback((docIds) => {
    selectedIdsRef.current = new Set(docIds);
    forceUpdate();
  }, []);

  const deselectAll = useCallback(() => {
    selectedIdsRef.current = new Set();
    forceUpdate();
  }, []);

  const isSelected = useCallback((docId) => {
    return selectedIdsRef.current.has(docId);
  }, []);

  return (
    <SelectionModeContext.Provider
      value={{
        isSelectionMode,
        enterSelectionMode,
        exitSelectionMode
      }}
    >
      <SelectionStateContext.Provider
        value={{
          selectedIds: selectedIdsRef.current,
          selectedCount: selectedIdsRef.current.size,
          toggleSelection,
          selectAll,
          deselectAll,
          isSelected
        }}
      >
        {children}
      </SelectionStateContext.Provider>
    </SelectionModeContext.Provider>
  );
};

export const useSelectionModeContext = () => useContext(SelectionModeContext);
export const useSelectionStateContext = () => useContext(SelectionStateContext);

// Backwards compatibility hook for components that need both and haven't been optimized yet
export const useSelectionContext = () => {
  const mode = useContext(SelectionModeContext);
  const state = useContext(SelectionStateContext);
  return { ...mode, ...state };
};
