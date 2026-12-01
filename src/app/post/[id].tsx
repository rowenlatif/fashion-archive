import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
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
// and down through every post (Figma "POSTING"). "…" on a post you own offers
// Edit and Delete.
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

  // Jump to the tapped post once it has been laid out.
  const scrollRef = useRef<ScrollView>(null);
  const jumped = useRef(false);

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
      <ScrollView ref={scrollRef} contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.xxl }]}>
        {posts.map((post, index) => (
          <View
            key={post.id}
            style={[styles.page, index > 0 && styles.divider]}
            onLayout={(e) => {
              if (post.id === id && !jumped.current) {
                jumped.current = true;
                scrollRef.current?.scrollTo({ y: e.nativeEvent.layout.y, animated: false });
              }
            }}>
            <PostCard
              post={post}
              username={username}
              isOwner={post.userId === session?.user.id}
              onBack={goBack}
              onMore={() => setMenuFor(post)}
              voting={vote.isPending}
              onVote={(optionId) => vote.mutate({ postId: post.id, optionId })}
              onPressTag={openTag}
            />
          </View>
        ))}
      </ScrollView>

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
  list: {
    paddingTop: spacing.md,
  },
  page: {
    paddingBottom: spacing.xl,
  },
  divider: {
    paddingTop: spacing.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.stroke.gray200,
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
