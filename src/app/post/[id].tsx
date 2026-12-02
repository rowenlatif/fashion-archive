import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { FlowHeader } from '@/components/flow-header';
import { Icon } from '@/components/icon';
import { PostCard } from '@/components/post-card';
import { PostMenu } from '@/components/post-menu';
import { Text } from '@/components/text';
import { usePosts, useToggleLike, useVote, type Post } from '@/data/posts';
import { useGoBack } from '@/hooks/use-go-back';
import { useSession } from '@/hooks/use-session';
import { useFirstName } from '@/lib/display-name';
import { colors, spacing } from '@/theme';

// The post feed, opened from a tile: starts at the tapped post and scrolls up
// and down through every post (Figma "POSTING"). Back and "…" float at the
// top — tucked away while scrolling down, back as soon as you scroll up; "…"
// acts on the post currently in view (Edit / Delete if yours).
const HEADER_TOP = spacing.md;
// Room above and below the hairline that ends each post.
const POST_GAP = spacing.xxxl;
const BOTTOM_SPACE = spacing.xxl;
// How far below the top a post must reach to count as "in view".
const VISIBLE_OFFSET = 200;
// Scroll this far in one direction before the header hides or returns.
const SCROLL_SLOP = 6;
const HEADER_MS = 220;

export default function PostFeedScreen() {
  // ?single=1: just this post (opened from a board). ?by=<user>: only that
  // person's posts (opened from their profile). Otherwise the whole feed.
  const { id, single, by } = useLocalSearchParams<{ id: string; single?: string; by?: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data: allPosts = [], isLoading } = usePosts();
  const posts = single ? allPosts.filter((p) => p.id === id) : by ? allPosts.filter((p) => p.userId === by) : allPosts;
  const vote = useVote();
  const like = useToggleLike();
  const [menuFor, setMenuFor] = useState<Post | null>(null);

  // Jump to the tapped post once it has been laid out, then track which post
  // is in view (for "…").
  const scrollRef = useRef<ScrollView>(null);
  const jumped = useRef(false);
  const postTops = useRef<Record<string, number>>({});
  const [visibleId, setVisibleId] = useState<string | undefined>(id);

  // Header: hidden while scrolling down, shown while scrolling up (and at the
  // very top).
  const lastY = useRef(0);
  const [headerShown, setHeaderShown] = useState(true);
  const headerProgress = useSharedValue(1);
  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerProgress.get(),
    transform: [{ translateY: (headerProgress.get() - 1) * spacing.xl }],
  }));
  const showHeader = (show: boolean) => {
    if (show === headerShown) return;
    setHeaderShown(show);
    headerProgress.set(
      withTiming(show ? 1 : 0, {
        duration: HEADER_MS,
        easing: Easing.out(Easing.cubic),
      }),
    );
  };

  const onScroll = (y: number) => {
    const delta = y - lastY.current;
    if (y <= 0) showHeader(true);
    else if (delta > SCROLL_SLOP) showHeader(false);
    else if (delta < -SCROLL_SLOP) showHeader(true);
    if (Math.abs(delta) > SCROLL_SLOP || y <= 0) lastY.current = y;

    // The last post whose top is above a point a little below the header.
    let current = posts[0]?.id;
    for (const post of posts) {
      const top = postTops.current[post.id];
      if (top !== undefined && top <= y + VISIBLE_OFFSET) current = post.id;
    }
    if (current !== visibleId) setVisibleId(current);
  };

  const username = session?.user.email?.split('@')[0] ?? 'you';
  const cardName = useFirstName();
  const openTag = (tag: string) => router.push({ pathname: '/search', params: { q: tag } });

  if (posts.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <FlowHeader title="Post" onBack={goBack} />
        </View>
        {isLoading ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <Text variant="label" color="gray" style={styles.missing}>
            This post isn’t available.
          </Text>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Floats over the feed; hides on the way down, returns on the way up. */}
      <Animated.View
        style={[styles.stickyHeader, { top: insets.top }, headerStyle]}
        pointerEvents={headerShown ? 'box-none' : 'none'}>
        <Pressable onPress={goBack} hitSlop={spacing.sm} style={styles.headerButton} accessibilityLabel="Back">
          <Icon name="chevron" rotation={90} />
        </Pressable>
        <Pressable
          onPress={() => setMenuFor(posts.find((p) => p.id === visibleId) ?? posts[0])}
          hitSlop={spacing.sm}
          style={[styles.headerButton, styles.headerRight]}
          accessibilityLabel="More">
          <Icon name="more" />
        </Pressable>
      </Animated.View>

      <ScrollView
        ref={scrollRef}
        onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={64}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + BOTTOM_SPACE }]}>
        {posts.map((post, i) => (
          <View
            key={post.id}
            style={styles.page}
            onLayout={(e) => {
              postTops.current[post.id] = e.nativeEvent.layout.y;
              if (post.id === id && !jumped.current) {
                jumped.current = true;
                // The jump isn't a scroll down — keep the header showing.
                lastY.current = e.nativeEvent.layout.y;
                scrollRef.current?.scrollTo({
                  y: e.nativeEvent.layout.y,
                  animated: false,
                });
              }
            }}>
            <PostCard
              post={post}
              username={username}
              cardName={cardName}
              isOwner={post.userId === session?.user.id}
              voting={vote.isPending}
              onVote={(optionId) => vote.mutate({ postId: post.id, optionId })}
              onPressTag={openTag}
              onLike={() => like.mutate({ postId: post.id, liked: !post.likedByMe })}
            />
            {i < posts.length - 1 && <View style={styles.divider} />}
          </View>
        ))}
      </ScrollView>
      <BottomBlur />

      <PostMenu
        post={menuFor}
        isOwner={menuFor?.userId === session?.user.id}
        onClose={() => setMenuFor(null)}
        onDeleted={() => {
          if (posts.length <= 1) goBack();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  loading: {
    marginTop: spacing.xxl,
  },
  missing: {
    textAlign: 'center',
    paddingTop: spacing.xxxl,
  },
  // Back and "…" float over the feed; each post's title sits between them.
  stickyHeader: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
    paddingHorizontal: spacing.md,
    marginTop: HEADER_TOP,
  },
  headerButton: {
    width: 38,
    height: 32,
    justifyContent: 'center',
  },
  headerRight: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
  },
  list: {
    paddingTop: HEADER_TOP,
  },
  // Generous room between posts, split by a hairline.
  page: {
    paddingBottom: POST_GAP,
  },
  divider: {
    marginTop: POST_GAP,
    marginHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
});
