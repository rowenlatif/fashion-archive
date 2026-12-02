import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';

// Kept on the device: which city's events to show (set in Settings), and the
// events you looked at most recently.

const CITY_KEY = 'events-city';
const VIEWED_KEY = 'events-recently-viewed';
const MAX_VIEWED = 10;
export const EVERYWHERE = 'Everywhere';

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// null: not chosen yet (use your profile's city).
export function useEventsCity() {
  return useQuery({ queryKey: ['prefs', 'events-city'], queryFn: () => read<string | null>(CITY_KEY, null) });
}

export function useSetEventsCity() {
  const queryClient = useQueryClient();
  return async (city: string) => {
    await AsyncStorage.setItem(CITY_KEY, JSON.stringify(city));
    queryClient.setQueryData(['prefs', 'events-city'], city);
  };
}

export function useRecentlyViewedEvents() {
  return useQuery({ queryKey: ['prefs', 'events-viewed'], queryFn: () => read<string[]>(VIEWED_KEY, []) });
}

export function useMarkEventViewed() {
  const queryClient = useQueryClient();
  return async (id: string) => {
    const current = await read<string[]>(VIEWED_KEY, []);
    const next = [id, ...current.filter((x) => x !== id)].slice(0, MAX_VIEWED);
    await AsyncStorage.setItem(VIEWED_KEY, JSON.stringify(next));
    queryClient.setQueryData(['prefs', 'events-viewed'], next);
  };
}
