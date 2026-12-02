import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import type { Profile } from '@/data/profiles';
import { colors } from '@/theme';

// A profile picture, or the first letter of their name on gray.
export function Avatar({ profile, size, uri }: { profile?: Profile | null; size: number; uri?: string | null }) {
  const source = uri ?? profile?.avatarUrl;
  const letter = (profile?.firstName || profile?.handle || '').charAt(0).toUpperCase();
  // Brands get a rounded square, people a circle.
  const circle = { width: size, height: size, borderRadius: profile?.kind === 'brand' ? size * 0.22 : size / 2 };
  return (
    <View style={[styles.avatar, circle]}>
      {source ? (
        <Image source={{ uri: source }} style={circle} contentFit="cover" />
      ) : letter && size >= 28 ? (
        <Text variant={size >= 56 ? 'title' : 'label'} color="white">
          {letter}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.background.placeholder,
  },
});
