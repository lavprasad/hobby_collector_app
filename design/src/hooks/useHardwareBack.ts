import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';

/** Registers Android hardware back to navigate in-app before exiting. */
export function useHardwareBack(onBack: () => boolean, enabled = true): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled || !Capacitor.isNativePlatform()) return;

    let removeListener: (() => void) | undefined;

    void (async () => {
      const { App } = await import('@capacitor/app');
      const handle = await App.addListener('backButton', () => {
        const handled = onBackRef.current();
        if (!handled) {
          void App.exitApp();
        }
      });
      removeListener = () => handle.remove();
    })();

    return () => removeListener?.();
  }, [enabled]);
}
