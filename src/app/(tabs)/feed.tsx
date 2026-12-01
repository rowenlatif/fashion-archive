import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { Fab } from '@/components/fab';
import { useTabBarInset } from '@/components/glass-tab-bar';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { formatOutfitDate } from '@/data/outfits';
import { postLabel, usePosts, type Post } from '@/data/posts';
import { colors, spacing } from '@/theme';

const LOGO_A = require('@/assets/images/brand/logo-a.svg');
const COLUMNS = 2;
const GAP = spacing.md;
const IMAGE_ASPECT = 0.66;
// Placeholder cards after the real posts, until there's more content.
const MIN_CARDS = 6;

// Feed: posts as cards in two columns, each with a little context under the
// photo (title, date, looks, poll) — set apart from the plain photo grid of
// your own archive. + (bottom right, like Library) creates a post.
export default function FeedScreen() {
  const router = useRouter();
  const tabBarInset = useTabBarInset();
  const { width } = useWindowDimensions();
  const { data: posts = [] } = usePosts();

  const cardWidth = (width - spacing.md * 2 - GAP) / COLUMNS;
  const placeholders = Math.max(0, MIN_CARDS - posts.length);
  const cards: (Post | null)[] = [...posts, ...Array.from({ length: placeholders }, () => null)];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.logo} accessibilityRole="header" accessibilityLabel="Archive">
          <Image source={LOGO_A} style={styles.logoGlyph} contentFit="contain" />
          <Text variant="title">RCHIVE</Text>
        </View>
        <Pressable
          style={styles.notifications}
          hitSlop={spacing.sm}
          onPress={() => router.push('/notifications')}
          accessibilityLabel="Notifications">
          <Icon name="bell" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: tabBarInset + spacing.xxxl }]}>
        {cards.map((post, i) =>
          post ? (
            <FeedCard key={post.id} post={post} width={cardWidth} onPress={() => router.push(`/post/${post.id}`)} />
          ) : (
            <PlaceholderCard key={`placeholder-${i}`} width={cardWidth} />
          ),
        )}
      </ScrollView>

      <BottomBlur />
      <View style={[styles.fabWrap, { bottom: tabBarInset + spacing.lg }]}>
        <Fab onPress={() => router.push('/create-post')} accessibilityLabel="Create post" />
      </View>
    </SafeAreaView>
  );
}

function FeedCard({ post, width, onPress }: { post: Post; width: number; onPress: () => void }) {
  const cover = post.outfits[0]?.outfit;
  const count = post.outfits.length;
  const title = count === 1 ? cover?.title || postLabel(post) : postLabel(post);
  const detail = [formatOutfitDate(post.createdAt.slice(0, 10)), count > 1 ? `${count} looks` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable style={{ width }} onPress={onPress}>
      <View style={[styles.image, { height: width / IMAGE_ASPECT }]}>
        {cover && <Image source={{ uri: cover.photoUrl }} style={styles.fill} contentFit="contain" />}
        <View style={styles.badges}>
          {post.poll && (
            <View style={styles.badge}>
              <Icon name="feed" color="white" />
            </View>
          )}
          {count > 1 && (
            <View style={styles.badge}>
              <Icon name="multiselect" color="white" />
            </View>
          )}
        </View>
      </View>
      <View style={styles.info}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="mono" color="gray" numberOfLines={1}>
          {detail}
        </Text>
      </View>
    </Pressable>
  );
}

function PlaceholderCard({ width }: { width: number }) {
  return (
    <View style={{ width }}>
      <View style={[styles.image, styles.placeholder, { height: width / IMAGE_ASPECT }]} />
      <View style={styles.info}>
        <View style={[styles.placeholderLine, { width: width * 0.6 }]} />
        <View style={[styles.placeholderLine, styles.placeholderLineShort, { width: width * 0.4 }]} />
      </View>
    </View>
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
    paddingBottom: spacing.md,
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
  notifications: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: GAP,
    rowGap: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  image: {
    backgroundColor: colors.background.gray50,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  badges: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  badge: {
    padding: spacing.xs,
    borderRadius: spacing.sm,
    backgroundColor: colors.background.blackOverlay,
  },
  info: {
    gap: 2,
    paddingTop: spacing.sm,
  },
  placeholder: {
    backgroundColor: colors.background.placeholder,
  },
  placeholderLine: {
    height: 12,
    borderRadius: 2,
    backgroundColor: colors.background.placeholder,
  },
  placeholderLineShort: {
    marginTop: spacing.xs,
  },
  fabWrap: {
    position: 'absolute',
    right: spacing.xxl,
  },
});
