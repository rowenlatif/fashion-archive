import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import {
  BOARD_TITLE_MAX,
  useAddCollaborator,
  useBoard,
  useDeleteBoard,
  useRemoveCollaborator,
  useRemoveEntry,
  useUpdateBoard,
  type BoardEntry,
} from '@/data/boards';
import { postTitle } from '@/data/posts';
import { displayName, useProfileSearch, type Profile } from '@/data/profiles';
import { VISIBILITY_LABELS, VISIBILITY_OPTIONS } from '@/data/visibility';
import { useGoBack } from '@/hooks/use-go-back';
import { useSession } from '@/hooks/use-session';
import { errorMessage } from '@/lib/error-message';
import { shareLink } from '@/lib/share-link';
import { colors, iconSizes, radii, spacing, typography } from '@/theme';

const COLUMNS = 2;
const ENTRY_ASPECT = 0.75;
const RESULT_AVATAR = 32;
const MEMBER_AVATAR = 24;
const ADDED_BY_AVATAR = 16;

// A board: what's been saved to it (pieces, outfits, posts), who it's shared
// with, and — for the owner — inviting collaborators, renaming, who sees it.
// Collaborators add to it too ("Add fit", or any post's "Save to lookbook…").
export default function BoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { session } = useSession();
  const me = session?.user.id;
  const { data: board, isLoading } = useBoard(id);
  const updateBoard = useUpdateBoard();
  const deleteBoard = useDeleteBoard();
  const removeEntry = useRemoveEntry();
  const removeCollaborator = useRemoveCollaborator();
  const [menuOpen, setMenuOpen] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [choosingVisibility, setChoosingVisibility] = useState(false);

  const cell = (width - spacing.md * 2 - spacing.md) / COLUMNS;
  const isOwner = !!board && board.ownerId === me;
  const isSaved = board?.kind === 'saved';
  const shared = !!board && board.members.length > 0;
  const people = board ? [board.owner, ...board.members].filter((p): p is Profile => !!p) : [];

  const fail = (title: string) => (e: unknown) => Alert.alert(title, errorMessage(e, 'Please try again.'));

  const after = (run: () => void) => () => {
    setMenuOpen(false);
    runAfterSheetCloses(run);
  };

  const rename = () =>
    Alert.prompt(
      'Rename lookbook',
      undefined,
      (title) => {
        if (title?.trim() && board)
          updateBoard
            .mutateAsync({ id: board.id, title: title.trim().slice(0, BOARD_TITLE_MAX) })
            .catch(fail('Couldn’t rename'));
      },
      'plain-text',
      board?.title,
    );

  const confirmDelete = () =>
    Alert.alert('Delete this lookbook?', 'What’s saved on it stays where it came from.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteBoard.mutateAsync(board!.id);
            goBack();
          } catch (e) {
            fail('Couldn’t delete')(e);
          }
        },
      },
    ]);

  const leave = () =>
    Alert.alert('Leave this lookbook?', 'You won’t see it or be able to add to it anymore.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeCollaborator.mutateAsync({ boardId: board!.id, userId: me! });
            goBack();
          } catch (e) {
            fail('Couldn’t leave')(e);
          }
        },
      },
    ]);

  const onLongPressEntry = (entry: BoardEntry) => {
    if (!board || (entry.addedBy !== me && !isOwner)) return;
    Alert.alert('Remove from lookbook?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeEntry.mutateAsync(entry.id).catch(fail('Couldn’t remove')),
      },
    ]);
  };

  const openEntry = (entry: BoardEntry) => {
    if (entry.kind === 'post') router.push({ pathname: '/post/[id]', params: { id: entry.post.id, single: '1' } });
    else if (entry.kind === 'outfit') router.push(`/outfit/${entry.outfit.id}`);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader
          title={board?.title ?? ''}
          onBack={goBack}
          action={
            board && (
              <Pressable onPress={() => setMenuOpen(true)} hitSlop={spacing.md} accessibilityLabel="Lookbook options">
                <Icon name="more" />
              </Pressable>
            )
          }
        />
      </View>

      {!board ? (
        <Text variant="label" color="gray" style={styles.missing}>
          {isLoading ? '' : 'This lookbook isn’t available.'}
        </Text>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}>
          {/* What's on it, who it's shared with; adding fits is the main thing. */}
          <View style={styles.summary}>
            {/* Faces only once the board is shared with someone. */}
            {shared && (
              <View style={styles.avatars}>
                {people.map((person, i) => (
                  <Pressable
                    key={person.id}
                    onPress={() => router.push(`/user/${person.id}`)}
                    style={i > 0 && styles.overlap}
                    accessibilityLabel={displayName(person)}>
                    <View style={styles.avatarRing}>
                      <Avatar profile={person} size={MEMBER_AVATAR} />
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
            <View style={styles.summaryText}>
              <Text variant="mono" color="gray" numberOfLines={1}>
                {board.entries.length === 1 ? '1 saved' : `${board.entries.length} saved`}
                {shared ? `   shared with ${board.members.map(displayName).join(', ')}` : ''}
                {!shared && !isSaved && board.visibility !== 'private' ? `   ${VISIBILITY_LABELS[board.visibility]}` : ''}
              </Text>
              {/* A lock marks a private lookbook. */}
              {!shared && (isSaved || board.visibility === 'private') && (
                <Icon name="lock" size={iconSizes.inline} color="gray" />
              )}
            </View>
            <Pressable
              style={styles.addFit}
              onPress={() => router.push({ pathname: '/board/add/[id]', params: { id: board.id } })}
              accessibilityRole="button">
              <Icon name="plus" size={9} color="white" />
              <Text variant="mono" color="white">
                Add fit
              </Text>
            </Pressable>
          </View>

          {board.entries.length === 0 ? (
            <Text variant="label" color="gray" style={styles.empty}>
              Add your outfits and pieces, or save posts here from any post’s “…”.
            </Text>
          ) : (
            <View style={styles.grid}>
              {board.entries.map((entry) => (
                <Pressable
                  key={entry.id}
                  style={{ width: cell }}
                  onPress={() => openEntry(entry)}
                  onLongPress={() => onLongPressEntry(entry)}>
                  <View style={[styles.entryImage, { height: cell / ENTRY_ASPECT }]}>
                    <Image source={{ uri: entryImage(entry) }} style={styles.fill} contentFit="contain" />
                  </View>
                  <View style={styles.entryInfo}>
                    {shared && (
                      <Avatar profile={people.find((p) => p.id === entry.addedBy) ?? null} size={ADDED_BY_AVATAR} />
                    )}
                    <Text variant="mono" numberOfLines={1} style={styles.entryTitle}>
                      {entryTitle(entry)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      <ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
        {board && (
          <>
            <Option
              icon="share"
              label="Share link"
              onPress={after(() => shareLink(board.title, `/board/${board.id}`))}
            />
            {isOwner && !isSaved && (
              <>
                <Option icon="edit" label="Rename" onPress={after(rename)} />
                <Option icon="eye" label="Change visibility" onPress={after(() => setChoosingVisibility(true))} />
                <Option icon="invite" label="Invite collaborators" onPress={after(() => setInviting(true))} />
                {board.members.map((member) => (
                  <Option
                    key={member.id}
                    icon="close"
                    label={`Remove ${displayName(member)}`}
                    onPress={after(() =>
                      removeCollaborator
                        .mutateAsync({ boardId: board.id, userId: member.id })
                        .catch(fail('Couldn’t remove')),
                    )}
                  />
                ))}
                <Option icon="trash" label="Delete lookbook" destructive onPress={after(confirmDelete)} />
              </>
            )}
            {!isOwner && <Option icon="close" label="Leave lookbook" destructive onPress={after(leave)} />}
          </>
        )}
      </ActionSheet>

      <ActionSheet visible={choosingVisibility} onClose={() => setChoosingVisibility(false)} title="Visibility">
        {board &&
          VISIBILITY_OPTIONS.map((option) => (
            <Option
              key={option}
              icon={option === board.visibility ? 'check' : 'eye'}
              label={VISIBILITY_LABELS[option]}
              onPress={() => {
                setChoosingVisibility(false);
                if (option !== board.visibility) {
                  updateBoard.mutateAsync({ id: board.id, visibility: option }).catch(fail('Couldn’t change it'));
                }
              }}
            />
          ))}
      </ActionSheet>

      {board && (
        <InviteSheet
          visible={inviting}
          boardId={board.id}
          exclude={[board.ownerId, ...board.members.map((m) => m.id)]}
          onClose={() => setInviting(false)}
        />
      )}
    </SafeAreaView>
  );
}

function entryImage(entry: BoardEntry): string | undefined {
  if (entry.kind === 'item') return entry.item.cutoutImageUrl ?? entry.item.imageUrl;
  if (entry.kind === 'outfit') return entry.outfit.photoUrl;
  return entry.post.outfits[0]?.outfit.photoUrl;
}

function entryTitle(entry: BoardEntry): string {
  if (entry.kind === 'item') return entry.item.title;
  if (entry.kind === 'outfit') return entry.outfit.title || 'Outfit';
  return postTitle(entry.post);
}

// Find people by handle or name and add them to the board.
function InviteSheet({
  visible,
  boardId,
  exclude,
  onClose,
}: {
  visible: boolean;
  boardId: string;
  exclude: string[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const { data: results = [] } = useProfileSearch(query);
  const addCollaborator = useAddCollaborator();
  const people = results.filter((p) => !exclude.includes(p.id));

  return (
    <ActionSheet visible={visible} onClose={onClose} title="Invite to lookbook">
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by name or @handle"
        placeholderTextColor={colors.text.gray}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.search}
      />
      {query.trim().length >= 2 && people.length === 0 && (
        <Text variant="mono" color="gray">
          No one found.
        </Text>
      )}
      {people.map((person) => (
        <View key={person.id} style={styles.result}>
          <Avatar profile={person} size={RESULT_AVATAR} />
          <View style={styles.resultText}>
            <Text variant="label">{displayName(person)}</Text>
            <Text variant="mono" color="gray">
              @{person.handle}
            </Text>
          </View>
          <Text
            variant="labelBold"
            onPress={() =>
              addCollaborator
                .mutateAsync({ boardId, userId: person.id })
                .then(() => setQuery(''))
                .catch((e) => Alert.alert('Couldn’t invite', errorMessage(e, 'Please try again.')))
            }>
            Add
          </Text>
        </View>
      ))}
    </ActionSheet>
  );
}

function Option({
  icon,
  label,
  destructive = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.option} onPress={onPress}>
      <View style={styles.optionIcon}>
        <Icon name={icon} color={destructive ? 'red' : 'black'} />
      </View>
      <Text variant="label" color={destructive ? 'red' : undefined}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    paddingRight: spacing.md,
  },
  missing: {
    paddingHorizontal: spacing.md,
  },
  content: {
    gap: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatars: {
    flexDirection: 'row',
  },
  overlap: {
    marginLeft: -spacing.sm,
  },
  // A white ring so overlapping faces stay distinct.
  avatarRing: {
    borderWidth: 2,
    borderColor: colors.background.white,
    borderRadius: MEMBER_AVATAR,
  },
  addFit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.tile,
    backgroundColor: colors.background.black,
  },
  summaryText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  empty: {
    paddingVertical: spacing.xxl,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: spacing.lg,
  },
  entryImage: {
    backgroundColor: colors.background.gray50,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
    borderRadius: radii.tile,
    overflow: 'hidden',
    padding: spacing.sm,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  entryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  entryTitle: {
    flex: 1,
  },
  search: {
    ...typography.satoshiLabel,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
    color: colors.text.black,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  resultText: {
    flex: 1,
    gap: 2,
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
