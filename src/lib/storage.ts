import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { AppProject, DEFAULT_SETTINGS, OpenRouterSettings } from '@/types/appforge';

const PROJECTS_KEY = 'appforge.mobile.projects.v1';
const SETTINGS_KEY = 'appforge.mobile.settings.v1';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export async function loadProjects(): Promise<AppProject[]> {
  try {
    const raw = await AsyncStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveProjects(projects: AppProject[]): Promise<void> {
  try {
    await AsyncStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage errors gracefully
  }
}

export async function loadSettings(): Promise<OpenRouterSettings> {
  const envKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || '';
  try {
    const raw =
      process.env.EXPO_OS === 'web'
        ? await AsyncStorage.getItem(SETTINGS_KEY)
        : await SecureStore.getItemAsync(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, apiKey: envKey };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      apiKey: (parsed?.apiKey && String(parsed.apiKey).trim()) || envKey,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, apiKey: envKey };
  }
}

export async function saveSettings(settings: OpenRouterSettings): Promise<void> {
  try {
    const serialized = JSON.stringify(settings);
    if (process.env.EXPO_OS === 'web') {
      await AsyncStorage.setItem(SETTINGS_KEY, serialized);
    } else {
      await SecureStore.setItemAsync(SETTINGS_KEY, serialized);
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

