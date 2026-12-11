import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// Multipliers for every Tailwind text size; the OS font scale still applies on top.
export const textSizes = { default: 1, large: 1.15, larger: 1.3 } as const;

export type TextSize = keyof typeof textSizes;

const STORAGE_KEY = 'pulseDrop.textSize';
const isTextSize = (v: string | null): v is TextSize => !!v && v in textSizes;

let current: TextSize = 'default';
const listeners = new Set<() => void>();

export async function restoreTextSize() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (isTextSize(saved)) current = saved;
  } catch {
    // Storage unavailable: keep the default size.
  }
}

export function setTextSize(size: TextSize) {
  current = size;
  listeners.forEach((l) => l());
  AsyncStorage.setItem(STORAGE_KEY, size).catch(() => {});
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTextSize = () => useSyncExternalStore(subscribe, () => current);
