import { useRouter } from 'expo-router';
import { useCallback } from 'react';

// router.back(), but falls back to Home when there's no screen to return to —
// e.g. the web page was refreshed on a sub-screen, or a deep link opened one
// directly. Plain router.back() hits a dead end ("GO_BACK was not handled").
export function useGoBack() {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);
}
