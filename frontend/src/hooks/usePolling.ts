import { useCallback, useEffect, useRef, useState } from "react";

interface PollingState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;          // true while a request is in flight
  lastUpdated: Date | null;  // time of the last successful fetch
  refresh: () => void;       // fetch now, without waiting for the timer
}

/** Calls fetchFn now and every intervalMs. Keeps the last good data if a refresh fails. */
export function usePolling<T>(fetchFn: () => Promise<T>, intervalMs: number): PollingState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const result = await fetchFn();
      if (request !== latestRequest.current) return; // a newer request has started; drop this one
      setData(result);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [fetchFn]);

  useEffect(() => {
    load();
    const id = setInterval(load, intervalMs);
    return () => clearInterval(id);
  }, [load, intervalMs]);

  return { data, error, loading, lastUpdated, refresh: load };
}
