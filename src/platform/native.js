/* Android uygulamasına özel davranışlar. Tarayıcıda hiçbir şey yapmaz. */
export const isNative = () => !!globalThis.Capacitor?.isNativePlatform?.();
export async function bindNative({ onBack, onSleep }) {
  if (!isNative()) return;
  const { App } = await import('@capacitor/app');
  App.addListener('backButton', () => { if (onBack() === false) App.exitApp(); });
  App.addListener('appStateChange', s => onSleep(!s.isActive));
}
