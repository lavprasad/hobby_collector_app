import { Capacitor } from '@capacitor/core';

/** Status bar + safe-area setup for native Android/iOS shells. */
export async function initNativeChrome(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#0f0a1a' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // StatusBar plugin unavailable
  }
}
