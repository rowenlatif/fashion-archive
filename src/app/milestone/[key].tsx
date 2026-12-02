import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { FlowHeader } from '@/components/flow-header';
import { MilestoneCard } from '@/components/milestone-card';
import { Pill } from '@/components/pill';
import { Text } from '@/components/text';
import { DEFAULT_VISIBILITY } from '@/data/post-draft';
import { useCardSuggestions, useDismissCard } from '@/data/milestones';
import { useCreateCardPost, VISIBILITY_LABELS, type PostVisibility } from '@/data/posts';
import { useGoBack } from '@/hooks/use-go-back';
import { useFirstName } from '@/lib/display-name';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing, typography } from '@/theme';

const CTA_SPACE = 43 + spacing.lg * 2;

// Posting a generated card: the card is set down and stamped, then a caption
// and who sees it — nothing to build. "Not now" stops offering it.
export default function MilestonePostScreen() {
  const { key, dev } = useLocalSearchParams<{ key: string; dev?: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { suggestions, isLoading } = useCardSuggestions(__DEV__ && dev === '1');
  const createCardPost = useCreateCardPost();
  const dismissCard = useDismissCard();
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>(DEFAULT_VISIBILITY);
  const [error, setError] = useState<string | null>(null);
  const username = useFirstName();

  // Held once found, so posting (which removes it from the list) doesn't
  // blank the screen mid-transition.
  const found = suggestions.find((s) => s.key === key);
  const [suggestion, setSuggestion] = useState(found);
  if (found && !suggestion) setSuggestion(found);

  const onPost = async () => {
    if (!suggestion || createCardPost.isPending) return;
    setError(null);
    try {
      const id = await createCardPost.mutateAsync({
        card: suggestion.card,
        cardKey: suggestion.key,
        caption,
        tags: [],
        visibility,
      });
      router.dismissTo('/feed');
      router.push(`/post/${id}`);
    } catch (e) {
      setError(errorMessage(e, 'Something went wrong posting this card.'));
    }
  };

  const onNotNow = () => {
    if (suggestion) dismissCard.mutate(suggestion.key);
    goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title="Post Card" onBack={goBack} />
      </View>

      {!suggestion ? (
        <Text variant="label" color="gray" style={styles.missing}>
          {isLoading ? '' : 'This card isn’t available anymore.'}
        </Text>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + CTA_SPACE + spacing.xl }]}>
          <View style={styles.desk}>
            <View style={styles.deskCard}>
              <MilestoneCard card={suggestion.card} name={username} animate />
            </View>
          </View>

          <View style={styles.section}>
            {suggestion.nudge && (
              <Text variant="caption">Just for you — post it only if you want to.</Text>
            )}
            <TextInput
              value={caption}
              onChangeText={setCaption}
              placeholder="Add a caption…"
              placeholderTextColor={colors.text.gray}
              multiline
              style={styles.caption}
            />
          </View>

          <View style={[styles.section, styles.lastSection]}>
            <Text variant="caption">Visibility</Text>
            <View style={styles.pills}>
              {(Object.keys(VISIBILITY_LABELS) as PostVisibility[]).map((v) => (
                <Pill key={v} soft label={VISIBILITY_LABELS[v]} selected={visibility === v} onPress={() => setVisibility(v)} />
              ))}
            </View>
            <Pressable onPress={onNotNow} hitSlop={spacing.sm} style={styles.notNow}>
              <Text variant="label" color="gray">
                Not now
              </Text>
            </Pressable>
          </View>

          {error && (
            <Text variant="caption" style={styles.error}>
              {error}
            </Text>
          )}
        </ScrollView>
      )}

      {suggestion && (
        <View style={[styles.cta, { bottom: insets.bottom + spacing.lg }]}>
          <Button
            label={createCardPost.isPending ? 'Posting…' : 'Post'}
            size="large"
            onPress={onPost}
            disabled={createCardPost.isPending}
          />
        </View>
      )}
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
  missing: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xxxl,
  },
  content: {
    gap: spacing.lg,
  },
  desk: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    backgroundColor: colors.background.gray50,
  },
  deskCard: {
    transform: [{ rotate: '-0.8deg' }],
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
  caption: {
    ...typography.satoshiLabel,
    minHeight: 64,
    color: colors.text.black,
    textAlignVertical: 'top',
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  notNow: {
    alignSelf: 'flex-start',
    paddingTop: spacing.sm,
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
