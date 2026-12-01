import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTabBarInset } from '@/components/glass-tab-bar';
import { Icon } from '@/components/icon';
import { PlaceholderGrid, type GridTile } from '@/components/placeholder-grid';
import { Text } from '@/components/text';
import { usePosts } from '@/data/posts';
import { colors, shadows, spacing } from '@/theme';

const LOGO_A = require('@/assets/images/brand/logo-a.svg');

// Feed (Figma "FEED"): the ARCHIVE logo with notifications and create-post
// buttons, over a three-column grid of posts. Your posts come first; gray
// placeholders fill the rest until there's more content.
export default function FeedScreen() {
  const router = useRouter();
  const tabBarInset = useTabBarInset();
  const { data: posts = [] } = usePosts();
  const tiles: GridTile[] = posts
    .filter((post) => post.outfits.length > 0)
    .map((post) => {
      const cover = post.outfits[0].outfit;
      return {
        key: post.id,
        uri: cover.photoUrl,
        // Shown whole, never cropped.
        fit: 'contain',
        badge: post.outfits.length > 1 ? 'multiselect' : undefined,
        onPress: () => router.push(`/post/${post.id}`),
      };
    });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.logo} accessibilityRole="header" accessibilityLabel="Archive">
          <Image source={LOGO_A} style={styles.logoGlyph} contentFit="contain" />
          <Text variant="title">RCHIVE</Text>
        </View>
        <View style={styles.actions}>
          <Pressable
            style={styles.notifications}
            hitSlop={spacing.sm}
            onPress={() => router.push('/notifications')}
            accessibilityLabel="Notifications">
            <Icon name="bell" />
          </Pressable>
          <Pressable
            style={styles.create}
            hitSlop={spacing.sm}
            onPress={() => router.push('/create-post')}
            accessibilityLabel="Create post">
            <Icon name="plus" size={12} color="white" />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: tabBarInset + spacing.lg }}>
        <PlaceholderGrid tiles={tiles} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 11,
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Figma: the "a" glyph tucks 3pt into the wordmark.
  logoGlyph: {
    width: 21,
    height: 19.04,
    marginRight: -3,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  notifications: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: spacing.md,
  },
  create: {
    width: 24,
    height: 24,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button.black,
    ...shadows.button,
  },
});
