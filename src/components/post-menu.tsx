import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { Icon, type IconName } from '@/components/icon';
import { SaveToBoardSheet } from '@/components/save-to-board-sheet';
import { Text } from '@/components/text';
import { useAddToBoard, type EntryTarget } from '@/data/boards';
import { postTitle, useDeletePost, useSetPinned, type Post } from '@/data/posts';
import { errorMessage } from '@/lib/error-message';
import { shareLink } from '@/lib/share-link';
import { colors, spacing } from '@/theme';

type PostMenuProps = {
  // The post the menu is open for (null: closed).
  post: Post | null;
  isOwner: boolean;
  onClose: () => void;
  // After the post is deleted.
  onDeleted?: () => void;
};

// The "…" sheet for a post (feed tiles, profiles, the post feed): save,
// save to a board, share a link; for your own posts also pin, edit, delete.
export function PostMenu({ post, isOwner, onClose, onDeleted }: PostMenuProps) {
  const router = useRouter();
  const deletePost = useDeletePost();
  const setPinned = useSetPinned();
  const addToBoard = useAddToBoard();
  const [boardTarget, setBoardTarget] = useState<EntryTarget | null>(null);

  const confirmDelete = (target: Post) =>
    Alert.alert('Delete this post?', 'Your outfits stay in your archive.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePost.mutateAsync(target.id);
            onDeleted?.();
          } catch (e) {
            Alert.alert('Couldn’t delete this post', errorMessage(e, 'Please try again.'));
          }
        },
      },
    ]);

  // Closes the sheet, then runs the action once it's gone.
  const then = (run: (target: Post) => void) => () => {
    if (!post) return;
    const target = post;
    onClose();
    runAfterSheetCloses(() => run(target));
  };

  const fail = (title: string) => (e: unknown) => Alert.alert(title, errorMessage(e, 'Please try again.'));

  return (
    <>
      <ActionSheet visible={post !== null} onClose={onClose}>
        {post && (
          <>
            <View style={styles.info}>
              <Text variant="mono" color="gray">
                Posted {postedDate(post.createdAt)}
              </Text>
              {post.pinnedAt && (
                <View style={styles.pinnedRow}>
                  <PinIcon />
                  <Text variant="mono" color="gray">
                    {isOwner ? 'Pinned to your profile' : 'Pinned to their profile'}
                  </Text>
                </View>
              )}
            </View>
            <Option
              icon="bookmark"
              label="Save"
              onPress={then((p) => addToBoard.mutateAsync({ target: { postId: p.id } }).catch(fail('Couldn’t save')))}
            />
            <Option icon="grid" label="Save to lookbook…" onPress={then((p) => setBoardTarget({ postId: p.id }))} />
            <Option icon="share" label="Share link" onPress={then((p) => shareLink(postTitle(p), `/post/${p.id}`))} />
            {isOwner && (
              <Option
                icon="pin"
                iconNode={<PinIcon />}
                label={post.pinnedAt ? 'Unpin from profile' : 'Pin to profile'}
                onPress={then((p) =>
                  setPinned.mutateAsync({ postId: p.id, pinned: !p.pinnedAt }).catch(fail('Couldn’t pin')),
                )}
              />
            )}
            {/* Generated cards have nothing to edit in the composer. */}
            {isOwner && !post.card && (
              <Option
                icon="edit"
                label="Edit post"
                onPress={then((p) => router.push({ pathname: '/create-post', params: { edit: p.id } }))}
              />
            )}
            {isOwner && <Option icon="trash" label="Delete post" destructive onPress={then(confirmDelete)} />}
          </>
        )}
      </ActionSheet>
      <SaveToBoardSheet target={boardTarget} onClose={() => setBoardTarget(null)} />
    </>
  );
}

// "Posted Dec 1, 2026 at 3:12 PM".
function postedDate(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${day} at ${time}`;
}

// A push pin, solid black, stuck in at an angle.
function PinIcon() {
  return (
    <View style={styles.pin}>
      <Icon name="pin" filled />
    </View>
  );
}

function Option({
  icon,
  iconNode,
  label,
  destructive = false,
  onPress,
}: {
  icon: IconName;
  // Replaces the plain icon (the tilted pin).
  iconNode?: ReactNode;
  label: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.option} onPress={onPress}>
      <View style={styles.optionIcon}>{iconNode ?? <Icon name={icon} color={destructive ? 'red' : 'black'} />}</View>
      <Text variant="label" color={destructive ? 'red' : undefined}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // When it was posted, above the actions.
  info: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
  pinnedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pin: {
    transform: [{ rotate: '35deg' }],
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
