import { useEffect, useState, useCallback, useRef } from "react";
import { useGlobalLoader } from "./useGlobalLoader";

export function useAsyncData(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { startLoading, stopLoading } = useGlobalLoader();
  const tokenRef = useRef(Symbol("async-data"));

  const load = useCallback(async () => {
    const token = tokenRef.current;
    setLoading(true);
    setError(null);
    startLoading(token);
    try {
      const result = await fetcher();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
      stopLoading(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    const token = tokenRef.current;
    load();
    return () => {
      stopLoading(token);
    };
  }, [load, stopLoading]);

  return { data, loading, error, reload: load };
}
