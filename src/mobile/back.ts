import { onBackButtonPress } from "@tauri-apps/api/app";

/** Until it's stopped, Android's back gesture does this and doesn't leave the app. */
export function onBack(act: () => void): () => void {
  // Only Android has one, and anywhere else this is refused.
  const listening = onBackButtonPress(act).catch(() => null);
  return () => void listening.then((listener) => listener?.unregister());
}
