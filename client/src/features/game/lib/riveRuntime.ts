import { RuntimeLoader } from '@rive-app/webgl2';
import riveWasmUrl from '@rive-app/webgl2/rive.wasm?url';

let configured = false;

export function ensureRiveRuntimeConfigured(): void {
  if (configured) return;
  RuntimeLoader.setWasmUrl(riveWasmUrl);
  configured = true;
}

export async function preloadRiveWasm(): Promise<void> {
  ensureRiveRuntimeConfigured();
  await RuntimeLoader.awaitInstance();
}
