import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Hook for smooth page exit transitions.
 * Sets exiting=true, waits durationMs, then navigates.
 */
export function usePageTransition(durationMs = 600) {
  const [exiting, setExiting] = useState(false);
  const navigate = useNavigate();

  const navigateWithTransition = useCallback(
    (to: string) => {
      if (exiting) return;
      setExiting(true);
      setTimeout(() => {
        navigate(to, { replace: true });
      }, durationMs);
    },
    [exiting, navigate, durationMs],
  );

  return { exiting, navigateWithTransition };
}
