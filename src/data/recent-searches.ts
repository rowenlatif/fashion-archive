import AsyncStorage from '@react-native-async-storage/async-storage';

// Recent searches, newest first, kept on the device.
const STORAGE_KEY = 'recent-searches';
const MAX_RECENT = 8;

export async function loadRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export async function addRecentSearch(query: string, current: string[]): Promise<string[]> {
  const term = query.trim();
  if (!term) return current;
  const next = [term, ...current.filter((t) => t.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
