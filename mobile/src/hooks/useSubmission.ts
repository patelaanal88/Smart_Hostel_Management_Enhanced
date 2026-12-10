import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function useSubmission() {
  const { withSession } = useAuth();
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit(operation: (token: string) => Promise<unknown>, completed: () => void, message: string) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await withSession(operation);
      completed();
      setSuccess(message);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not submit. Please try again.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return { busy, error, setError, success, submit };
}
