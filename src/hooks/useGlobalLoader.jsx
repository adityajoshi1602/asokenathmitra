import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export const GLOBAL_LOADER_GIF_URL =
  "https://ik.imagekit.io/6y4xbkp25/anmitra/gif/3bodyAnim.gif?updatedAt=1798466728495";

const GlobalLoaderContext = createContext(null);

export function GlobalLoaderProvider({ children }) {
  const activeTokens = useRef(new Set());
  const showTimer = useRef(null);
  const [visible, setVisible] = useState(true); // Start visible for initial app load

  const syncVisibility = useCallback((immediate = false) => {
    const hasActive = activeTokens.current.size > 0;
    if (showTimer.current) {
      clearTimeout(showTimer.current);
      showTimer.current = null;
    }

    if (hasActive) {
      if (immediate) {
        setVisible(true);
      } else {
        // Avoid flashing loader on sub-80ms cached reads
        showTimer.current = setTimeout(() => {
          if (activeTokens.current.size > 0) {
            setVisible(true);
          }
        }, 80);
      }
    } else {
      setVisible(false);
    }
  }, []);

  const startLoading = useCallback(
    (token, immediate = false) => {
      activeTokens.current.add(token);
      syncVisibility(immediate);
    },
    [syncVisibility]
  );

  const stopLoading = useCallback(
    (token) => {
      activeTokens.current.delete(token);
      syncVisibility(false);
    },
    [syncVisibility]
  );

  // Release initial boot lock shortly after mount if no async fetch is active
  useEffect(() => {
    const bootTimer = setTimeout(() => {
      if (activeTokens.current.size === 0) {
        setVisible(false);
      }
    }, 180);
    return () => {
      clearTimeout(bootTimer);
      if (showTimer.current) clearTimeout(showTimer.current);
    };
  }, []);

  return (
    <GlobalLoaderContext.Provider value={{ visible, startLoading, stopLoading }}>
      {children}
    </GlobalLoaderContext.Provider>
  );
}

export function useGlobalLoader() {
  const ctx = useContext(GlobalLoaderContext);
  if (!ctx) {
    throw new Error("useGlobalLoader must be used inside GlobalLoaderProvider");
  }
  return ctx;
}
