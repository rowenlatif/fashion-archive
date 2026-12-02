import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { Pill } from '@/components/pill';
import { SortableRow } from '@/components/sortable-row';
import { Text } from '@/components/text';
import { useOutfit } from '@/data/outfits';
import { EMPTY_POLL, usePostDraft } from '@/data/post-draft';
import {
  MAX_HASHTAGS,
  MAX_POST_OUTFITS,
  mergeTags,
  POLL_DURATIONS_DAYS,
  POLL_MAX_OPTIONS,
  POLL_MIN_OPTIONS,
  POLL_OPTION_MAX,
  POLL_PROMPT_MAX,
  POST_TITLE_MAX,
  useCreatePost,
  usePost,
  useUpdatePost,
  VISIBILITY_LABELS,
  type PostVisibility,
} from '@/data/posts';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker } from '@/hooks/use-image-picker';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing, typography } from '@/theme';

const CARD_WIDTH = 96;
const CARD_PHOTO_HEIGHT = 148;
const CARD_HEIGHT = CARD_PHOTO_HEIGHT + 30;
const CARD_GAP = spacing.md;
const CTA_SPACE = 43 + spacing.lg * 2;
// Every row icon renders in the same square so the column lines up.
const ROW_ICON = 16;

// The post composer (Posting Spec), in three sections: words (collection
// name, caption, tags), extras (show items, remix, poll, prices), and who sees
// it (visibility). One outfit
// makes an OOTD, two or more a Collection. Opened with ?edit=<id> it edits
// that post instead.
export default function CreatePostScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const draft = usePostDraft();
  const createPost = useCreatePost();
  const updatePost = useUpdatePost();
  const { pickFromLibrary } = useImagePicker();
  const [reordering, setReordering] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Editing: load the post into the draft once.
  const { edit, outfit: startWith } = useLocalSearchParams<{ edit?: string; outfit?: string }>();
  const { data: existing } = usePost(edit);
  const loaded = useRef(false);
  useEffect(() => {
    if (existing && !loaded.current) {
      loaded.current = true;
      draft.loadForEdit(existing);
    }
  }, [existing, draft]);

  // Opened with ?outfit=<id> ("Post to feed" after logging): start with it.
  const { data: startOutfit } = useOutfit(startWith);
  const started = useRef(false);
  useEffect(() => {
    if (startOutfit && !started.current) {
      started.current = true;
      draft.setOutfits([startOutfit]);
    }
  }, [startOutfit, draft]);

  const editing = !!draft.editingPostId;
  const count = draft.outfits.length;
  const poll = draft.poll;
  const pollValid =
    !poll || (poll.prompt.trim().length > 0 && poll.options.filter((o) => o.trim()).length >= POLL_MIN_OPTIONS);
  const saving = createPost.isPending || updatePost.isPending;
  const canPost = count > 0 && pollValid && !saving;
  const captionOnlyTags = mergeTags([], draft.caption).filter((t) => !draft.tags.includes(t));

  const commitTag = () => {
    if (tagInput.trim()) draft.addTag(tagInput);
    setTagInput('');
  };

  const onPost = async () => {
    if (!canPost) return;
    setError(null);
    const input = {
      outfits: draft.outfits.map((o) => ({
        outfitId: o.outfit.id,
        backPhotoUri: o.backPhotoPath ? null : o.backPhotoUri,
        backPhotoPath: o.backPhotoPath,
      })),
      title: draft.title,
      caption: draft.caption,
      tags: tagInput.trim() ? [...draft.tags, tagInput] : draft.tags,
      showItems: draft.showItems,
      showPrices: draft.showPrices,
      allowRemix: draft.allowRemix,
      visibility: draft.visibility,
      poll: poll ? { ...poll, options: poll.options.filter((o) => o.trim()) } : null,
    };
    try {
      if (draft.editingPostId) {
        const id = draft.editingPostId;
        await updatePost.mutateAsync({ ...input, id, pollLocked: draft.pollLocked });
        draft.markFinished();
        router.dismissTo({ pathname: '/post/[id]', params: { id } });
        return;
      }
      const id = await createPost.mutateAsync(input);
      // Close the composer, then open the new post from Feed.
      draft.markFinished();
      router.dismissTo('/feed');
      router.push(`/post/${id}`);
    } catch (e) {
      setError(errorMessage(e, 'Something went wrong saving this post.'));
    }
  };

  const addBackPhoto = async (outfitId: string) => {
    const image = await pickFromLibrary();
    if (image) draft.setBackPhoto(outfitId, image.uri);
  };

  const renderCard = (id: string, index: number) => {
    const entry = draft.outfits.find((o) => o.outfit.id === id);
    if (!entry) return null;
    const { outfit, backPhotoUri } = entry;
    return (
      <View style={styles.outfitCard}>
        <View style={styles.outfitPhoto}>
          {/* Shown whole, never cropped. */}
          <Image source={{ uri: outfit.photoUrl }} style={styles.fill} contentFit="contain" />
          <View style={styles.order}>
            <Text variant="mono" color="white">
              {index + 1}
            </Text>
          </View>
          <Pressable
            style={styles.remove}
            onPress={() => draft.removeOutfit(outfit.id)}
            hitSlop={spacing.sm}
            accessibilityLabel="Remove outfit">
            <Icon name="close" size={8} color="white" />
          </Pressable>
        </View>
        {backPhotoUri ? (
          <View style={styles.backRow}>
            <Image source={{ uri: backPhotoUri }} style={styles.backThumb} contentFit="contain" />
            <Text variant="mono" style={styles.backLabel}>
              Back
            </Text>
            <Pressable onPress={() => draft.setBackPhoto(outfit.id, null)} hitSlop={spacing.sm}>
              <Icon name="close" size={8} color="gray" />
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.backRow} onPress={() => addBackPhoto(outfit.id)}>
            <Icon name="plus" size={10} />
            <Text variant="mono">Add back</Text>
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title={editing ? 'Edit Post' : 'New Post'} onBack={goBack} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + CTA_SPACE }]}>
        {/* Outfits */}
        <View style={styles.section}>
          {reordering && (
            <Pressable onPress={() => setReordering(false)} hitSlop={spacing.sm} style={styles.done}>
              <Text variant="labelBold">Done</Text>
            </Pressable>
          )}
          <ScrollView
            horizontal
            scrollEnabled={!reordering}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.outfits}>
            {count > 0 && (
              <SortableRow
                ids={draft.outfits.map((o) => o.outfit.id)}
                itemWidth={CARD_WIDTH}
                itemHeight={CARD_HEIGHT}
                gap={CARD_GAP}
                editing={reordering}
                onStartEditing={() => setReordering(true)}
                onReorder={draft.reorderOutfits}
                renderItem={renderCard}
              />
            )}
            {count < MAX_POST_OUTFITS && !reordering && (
              <Pressable style={styles.addCard} onPress={() => router.push('/create-post/pick-outfits')}>
                <Icon name="plus" size={20} />
                <Text variant="mono">{count === 0 ? 'Choose outfits' : 'Add more'}</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>

        {/* 1 · Name, caption and tags */}
        <View style={styles.section}>
          {count > 1 && (
            <TextInput
              value={draft.title}
              onChangeText={draft.setTitle}
              placeholder="Name your collection (optional)"
              placeholderTextColor={colors.text.gray}
              maxLength={POST_TITLE_MAX}
              returnKeyType="done"
              style={styles.titleInput}
            />
          )}
          <TextInput
            value={draft.caption}
            onChangeText={draft.setCaption}
            placeholder="Write a caption…"
            placeholderTextColor={colors.text.gray}
            multiline
            style={styles.caption}
          />
          <View style={styles.tagsBox}>
            <View style={styles.tagInputRow}>
              <Text variant="label" color="gray">
                #
              </Text>
              <TextInput
                value={tagInput}
                onChangeText={(text) => {
                  // A space or comma finishes a tag.
                  if (/[\s,]$/.test(text)) {
                    draft.addTag(text);
                    setTagInput('');
                  } else {
                    setTagInput(text);
                  }
                }}
                onSubmitEditing={commitTag}
                placeholder={draft.tags.length >= MAX_HASHTAGS ? `Up to ${MAX_HASHTAGS} tags` : 'Add tags'}
                placeholderTextColor={colors.text.gray}
                editable={draft.tags.length < MAX_HASHTAGS}
                autoCapitalize="none"
                autoCorrect={false}
                blurOnSubmit={false}
                returnKeyType="done"
                style={styles.tagInput}
              />
            </View>
            {(draft.tags.length > 0 || captionOnlyTags.length > 0) && (
              <View style={styles.tagChips}>
                {draft.tags.map((tag) => (
                  <Chip key={tag} label={`#${tag}`} onRemove={() => draft.removeTag(tag)} />
                ))}
                {/* #tags typed in the caption count too. */}
                {captionOnlyTags.map((tag) => (
                  <Chip key={`caption-${tag}`} label={`#${tag}`} />
                ))}
              </View>
            )}
          </View>
        </View>

        {/* 2 · Show items and poll */}
        <View style={styles.section}>
          <ToggleRow icon="hanger" label="Show items" value={draft.showItems} onChange={draft.setShowItems} />
          <ToggleRow icon="remix" label="Allow remix" value={draft.allowRemix} onChange={draft.setAllowRemix} />
          <ToggleRow
            icon="feed"
            label="Poll"
            value={poll !== null}
            onChange={(on) => draft.setPoll(on ? EMPTY_POLL : null)}
            disabled={draft.pollLocked}
          />
          {poll && (
            <View style={styles.poll}>
              {draft.pollLocked && (
                <Text variant="caption">This poll has votes, so only its end can change.</Text>
              )}
              <TextInput
                value={poll.prompt}
                onChangeText={(prompt) => draft.setPoll({ ...poll, prompt })}
                placeholder="Ask a question"
                placeholderTextColor={colors.text.gray}
                maxLength={POLL_PROMPT_MAX}
                editable={!draft.pollLocked}
                style={styles.pollInput}
              />
              {poll.options.map((option, i) => (
                <View key={i} style={styles.optionRow}>
                  <TextInput
                    value={option}
                    onChangeText={(text) =>
                      draft.setPoll({ ...poll, options: poll.options.map((o, j) => (j === i ? text : o)) })
                    }
                    placeholder={`Option ${i + 1}`}
                    placeholderTextColor={colors.text.gray}
                    maxLength={POLL_OPTION_MAX}
                    editable={!draft.pollLocked}
                    style={[styles.pollInput, styles.optionInput]}
                  />
                  {!draft.pollLocked && poll.options.length > POLL_MIN_OPTIONS && (
                    <Pressable
                      onPress={() => draft.setPoll({ ...poll, options: poll.options.filter((_, j) => j !== i) })}
                      hitSlop={spacing.sm}
                      accessibilityLabel="Remove option">
                      <Icon name="close" size={8} color="gray" />
                    </Pressable>
                  )}
                </View>
              ))}
              {!draft.pollLocked && poll.options.length < POLL_MAX_OPTIONS && (
                <Pressable
                  style={styles.addOption}
                  onPress={() => draft.setPoll({ ...poll, options: [...poll.options, ''] })}>
                  <Icon name="plus" size={10} />
                  <Text variant="label">Add option</Text>
                </Pressable>
              )}
              <View style={styles.duration}>
                <Text variant="caption">Ends in</Text>
                <View style={styles.pills}>
                  {POLL_DURATIONS_DAYS.map((days) => (
                    <Pill
                      key={days}
                      soft
                      label={days === 1 ? '1 day' : `${days} days`}
                      selected={poll.durationDays === days}
                      onPress={() => draft.setPoll({ ...poll, durationDays: days })}
                    />
                  ))}
                </View>
              </View>
            </View>
          )}
          <ToggleRow icon="price" label="Show prices" value={draft.showPrices} onChange={draft.setShowPrices} />
        </View>

        {/* 3 · Who sees it */}
        <View style={[styles.section, styles.lastSection]}>
          <View style={styles.toggleRow}>
            <RowIcon name="eye" />
            <Text variant="label" style={styles.toggleLabel}>
              Visibility
            </Text>
          </View>
          <View style={[styles.pills, styles.indented]}>
            {(Object.keys(VISIBILITY_LABELS) as PostVisibility[]).map((v) => (
              <Pill
                key={v}
                soft
                label={VISIBILITY_LABELS[v]}
                selected={draft.visibility === v}
                onPress={() => draft.setVisibility(v)}
              />
            ))}
          </View>
        </View>

        {error && (
          <Text variant="caption" style={styles.error}>
            {error}
          </Text>
        )}
      </ScrollView>

      <View style={[styles.cta, { bottom: insets.bottom + spacing.lg }]}>
        <Button
          label={saving ? 'Saving…' : editing ? 'Save changes' : 'Post'}
          size="large"
          onPress={onPost}
          disabled={!canPost}
        />
      </View>
    </SafeAreaView>
  );
}

type ToggleRowProps = {
  icon: IconName;
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

function ToggleRow({ icon, label, value, onChange, disabled }: ToggleRowProps) {
  return (
    <View style={styles.toggleRow}>
      <RowIcon name={icon} />
      <Text variant="label" style={styles.toggleLabel}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: colors.button.black, false: colors.stroke.gray200 }}
      />
    </View>
  );
}

function RowIcon({ name }: { name: IconName }) {
  return (
    <View style={styles.rowIcon}>
      <Icon name={name} size={ROW_ICON} />
    </View>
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
  content: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
  lastSection: {
    borderBottomWidth: 0,
  },
  done: {
    alignSelf: 'flex-end',
  },
  // Lines content up with the label text, past the row's icon.
  indented: {
    paddingLeft: ROW_ICON + spacing.md,
  },
  rowIcon: {
    width: ROW_ICON,
    height: ROW_ICON,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outfits: {
    gap: CARD_GAP,
    // Room for the lift and shake while reordering.
    paddingVertical: spacing.sm,
  },
  outfitCard: {
    width: CARD_WIDTH,
    gap: spacing.xs,
  },
  outfitPhoto: {
    width: CARD_WIDTH,
    height: CARD_PHOTO_HEIGHT,
    backgroundColor: colors.background.gray50,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  order: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button.black,
  },
  remove: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.blackOverlay,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 24,
  },
  backThumb: {
    width: 18,
    height: 24,
  },
  backLabel: {
    flex: 1,
  },
  addCard: {
    width: CARD_WIDTH,
    height: CARD_PHOTO_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
    borderStyle: 'dashed',
  },
  caption: {
    ...typography.satoshiLabel,
    minHeight: 64,
    color: colors.text.black,
    textAlignVertical: 'top',
  },
  titleInput: {
    ...typography.satoshiLabel,
    padding: 0,
    paddingVertical: spacing.xs,
    color: colors.text.black,
  },
  // Quiet: the input, chips beneath; the section's own rule closes it off.
  tagsBox: {
    gap: spacing.sm,
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  tagInput: {
    ...typography.satoshiLabel,
    flex: 1,
    padding: 0,
    color: colors.text.black,
  },
  tagChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  toggleLabel: {
    flex: 1,
  },
  poll: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: spacing.md,
    backgroundColor: colors.background.gray50,
  },
  pollInput: {
    ...typography.satoshiLabel,
    color: colors.text.black,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.sm,
    backgroundColor: colors.background.white,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  optionInput: {
    flex: 1,
  },
  addOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  duration: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    // Room for the pills' soft shadow.
    paddingVertical: spacing.xs,
  },
  error: {
    paddingHorizontal: spacing.md,
  },
  cta: {
    position: 'absolute',
    left: 22,
    right: 22,
  },
});
