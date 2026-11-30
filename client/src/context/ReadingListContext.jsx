import { createContext, useContext, useReducer, useEffect } from "react";

const STORAGE_KEY = "readingList";

const ReadingListContext = createContext(null);

function readingListReducer(state, action) {
  switch (action.type) {
    case "ADD_BOOK": {
      const exists = state.some((book) => book.id === action.payload.id);
      if (exists) {
        return state;
      }
      return [...state, action.payload];
    }
    case "REMOVE_BOOK":
      return state.filter((book) => book.id !== action.payload);
    case "CLEAR_LIST":
      return [];
    default:
      return state;
  }
}

function loadReadingList() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return [];
    }
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(
    readingListReducer,
    undefined,
    loadReadingList,
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList));
    } catch (error) {
      console.error("Failed to save reading list to localStorage:", error);
    }
  }, [readingList]);

  return (
    <ReadingListContext.Provider value={{ readingList, dispatch }}>
      {children}
    </ReadingListContext.Provider>
  );
}
// Fast Refresh prefers component-only files, but the hook belongs with its context.
// eslint-disable-next-line react-refresh/only-export-components
export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error("useReadingList must be used inside ReadingListProvider");
  }
  return context;
}
