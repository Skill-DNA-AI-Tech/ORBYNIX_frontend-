import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

/**
 * Smart polling hook:
 * - Fires immediately when the screen becomes focused & app is active.
 * - Pauses automatically when screen is unfocused OR app goes to background.
 * - Prevents overlapping in-flight requests.
 */
export function useSmartPoll(callback: () => Promise<void> | void, intervalMs: number, enabled = true): void {
  const isFocused = useIsFocused();
  const cbRef = useRef(callback);
  const inFlightRef = useRef(false);

  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || !isFocused) return;
    let active = true;

    const run = async () => {
      if (!active || inFlightRef.current || AppState.currentState !== 'active') {
        return;
      }
      inFlightRef.current = true;
      try {
        await cbRef.current();
      } finally {
        inFlightRef.current = false;
      }
    };

    void run();
    const timer = setInterval(() => void run(), intervalMs);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void run();
      }
    });

    return () => {
      active = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled, isFocused, intervalMs]);
}
