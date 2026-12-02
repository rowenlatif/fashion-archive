import * as Linking from 'expo-linking';
import { Share } from 'react-native';

// Links that open straight to a post, outfit, profile or board in the app —
// for sending a fit over Messages and the like. (App links for now; web
// links that work without the app need a hosted domain.)
export function appLink(path: string): string {
  return Linking.createURL(path);
}

export function shareLink(message: string, path: string) {
  const url = appLink(path);
  return Share.share({ message: `${message}\n${url}`, url });
}
