/** iOS SDK callbacks are one-shot and can be removed by unrelated native events. */
type NativeResponse = Record<string, unknown>;
type NativeWindow = Window & {
  iosCBHook?: (data: unknown) => void;
  webkit?: { messageHandlers?: { webToNativeInterface?: { postMessage: (data: unknown) => void } } };
};

export function requestIOSBiometric(
  action: string,
  payload: Record<string, string>,
  timeoutMs: number,
): Promise<NativeResponse> | null {
  const host = window as NativeWindow;
  const handler = host.webkit?.messageHandlers?.webToNativeInterface;
  if (!handler) return null;

  return new Promise((resolve, reject) => {
    const previous = host.iosCBHook;
    const cleanup = () => {
      clearTimeout(timer);
      if (host.iosCBHook === listener) host.iosCBHook = previous;
    };
    const listener = (raw: unknown) => {
      let response: NativeResponse | null = null;
      try {
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (parsed && typeof parsed === "object") response = parsed;
      } catch { /* unrelated malformed event */ }
      if (response?.type === action) {
        cleanup();
        resolve(response);
      }
      previous?.(raw);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Il telefono non ha confermato il Face ID. Riprova e completa la richiesta sullo schermo."));
    }, timeoutMs);
    host.iosCBHook = listener;
    try {
      handler.postMessage({ action, ...payload });
    } catch {
      cleanup();
      reject(new Error("Impossibile contattare il Face ID del telefono."));
    }
  });
}

export function biometricResponseFailed(data: any): boolean {
  return data == null || Boolean(data.error) || data.isSuccess === false ||
    data.success === false || ["failed", "cancelled", "canceled", "error"].includes(data.status);
}