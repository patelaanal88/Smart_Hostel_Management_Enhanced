import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function useService<T>(load: (token: string) => Promise<T>) {
  const { withSession } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++request.current;
    setBusy(true);
    setError(null);
    try {
      const result = await withSession(load);
      if (request.current === id) setData(result);
    } catch (failure) {
      if (request.current === id) setError(failure instanceof Error ? failure.message : 'Could not load this service.');
    } finally {
      if (request.current === id) setBusy(false);
    }
  }, [load, withSession]);

  useFocusEffect(useCallback(() => {
    void refresh();
    return () => { request.current++; };
  }, [refresh]));

  return { data, busy, error, refresh };
}
