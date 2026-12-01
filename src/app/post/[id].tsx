import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { BottomBlur } from '@/components/bottom-blur';
import { FlowHeader } from '@/components/flow-header';
import { Icon } from '@/components/icon';
import { PostCard } from '@/components/post-card';
import { Text } from '@/components/text';
import { useDeletePost, usePosts, useVote, type Post } from '@/data/posts';
import { useGoBack } from '@/hooks/use-go-back';
import { useSession } from '@/hooks/use-session';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing } from '@/theme';

// The post feed, opened from a tile: starts at the tapped post and scrolls up
// and down through every post (Figma "POSTING"). Back and "…" stay pinned at
// the top; "…" acts on the post currently in view (Edit / Delete if yours).
const HEADER_TOP = spacing.md;
const POST_GAP = 96;
const BOTTOM_SPACE = spacing.xxl;
// How far below the top a post must reach to count as "in view".
const VISIBLE_OFFSET = 200;

export default function PostFeedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data: posts = [], isLoading } = usePosts();
  const vote = useVote();
  const deletePost = useDeletePost();
  const [menuFor, setMenuFor] = useState<Post | null>(null);

  // Jump to the tapped post once it has been laid out, then track which post
  // is in view (for "…").
  const scrollRef = useRef<ScrollView>(null);
  const jumped = useRef(false);
  const postTops = useRef<Record<string, number>>({});
  const [visibleId, setVisibleId] = useState<string | undefined>(id);

  const onScroll = (y: number) => {
    // The last post whose top is above a point a little below the header.
    let current = posts[0]?.id;
    for (const post of posts) {
      const top = postTops.current[post.id];
      if (top !== undefined && top <= y + VISIBLE_OFFSET) current = post.id;
    }
    if (current !== visibleId) setVisibleId(current);
  };

  const username = session?.user.email?.split('@')[0] ?? 'you';
  const openTag = (tag: string) => router.push({ pathname: '/search', params: { q: tag } });

  const confirmDelete = (post: Post) =>
    Alert.alert('Delete this post?', 'Your outfits stay in your archive.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePost.mutateAsync(post.id);
            if (posts.length <= 1) goBack();
          } catch (e) {
            Alert.alert('Couldn’t delete this post', errorMessage(e, 'Please try again.'));
          }
        },
      },
    ]);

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
      {/* Pinned while scrolling. */}
      <View style={[styles.stickyHeader, { top: insets.top }]}>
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
      </View>

      <ScrollView
        ref={scrollRef}
        onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={64}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + BOTTOM_SPACE }]}>
        {posts.map((post) => (
          <View
            key={post.id}
            style={styles.page}
            onLayout={(e) => {
              postTops.current[post.id] = e.nativeEvent.layout.y;
              if (post.id === id && !jumped.current) {
                jumped.current = true;
                scrollRef.current?.scrollTo({ y: e.nativeEvent.layout.y, animated: false });
              }
            }}>
            <PostCard
              post={post}
              username={username}
              isOwner={post.userId === session?.user.id}
              voting={vote.isPending}
              onVote={(optionId) => vote.mutate({ postId: post.id, optionId })}
              onPressTag={openTag}
            />
          </View>
        ))}
      </ScrollView>
      <BottomBlur />

      <ActionSheet visible={menuFor !== null} onClose={() => setMenuFor(null)}>
        {menuFor && menuFor.userId === session?.user.id ? (
          <>
            <Pressable
              style={styles.option}
              onPress={() => {
                const postId = menuFor.id;
                setMenuFor(null);
                runAfterSheetCloses(() => router.push({ pathname: '/create-post', params: { edit: postId } }));
              }}>
              <View style={styles.optionIcon}>
                <Icon name="edit" />
              </View>
              <Text variant="label">Edit post</Text>
            </Pressable>
            <Pressable
              style={styles.option}
              onPress={() => {
                const post = menuFor;
                setMenuFor(null);
                runAfterSheetCloses(() => confirmDelete(post));
              }}>
              <View style={styles.optionIcon}>
                <Icon name="trash" color="red" />
              </View>
              <Text variant="label" color="red">
                Delete post
              </Text>
            </Pressable>
          </>
        ) : (
          <Text variant="label" color="gray">
            Nothing to do here yet.
          </Text>
        )}
      </ActionSheet>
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
  // Generous room between posts.
  page: {
    paddingBottom: POST_GAP,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  optionIcon: {
    width: 12,
    alignItems: 'center',
  },
});
