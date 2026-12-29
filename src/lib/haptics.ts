import * as Haptics from 'expo-haptics';

const isNative = process.env.EXPO_OS === 'ios' || process.env.EXPO_OS === 'android';

let lastTypeTick = 0;

/** Crisp soft tick for toggles, drawer, mode switch, chips */
export function tapSelection(): void {
  if (!isNative) return;
  Haptics.selectionAsync().catch(() => { });
}

/** Tactile light press for send, submit, attach, card open */
export function tapLight(): void {
  if (!isNative) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
}

/** Solid medium tap for opening live app or reloading */
export function tapMedium(): void {
  if (!isNative) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
}

/** Subtle rhythmic ChatGPT-style tick while AI is streaming / typing */
export function typeTick(intervalMs = 190): void {
  if (!isNative) return;
  const now = Date.now();
  if (now - lastTypeTick < intervalMs) return;
  lastTypeTick = now;
  Haptics.selectionAsync().catch(() => { });
}

/** Satisfying double-tap success when an app finishes building */
export function notifySuccess(): void {
  if (!isNative) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
}

/** Crisp error feedback */
export function notifyError(): void {
  if (!isNative) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => { });
}

