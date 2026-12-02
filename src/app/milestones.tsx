import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlowHeader } from '@/components/flow-header';
import { MilestoneCard } from '@/components/milestone-card';
import { Text } from '@/components/text';
import { useCardSuggestions, useDismissCard } from '@/data/milestones';
import { useGoBack } from '@/hooks/use-go-back';
import { useFirstName } from '@/lib/display-name';
import { colors, spacing } from '@/theme';

// Every generated card that's ready to post, each with its ask. Opened from
// the Feed prompt ("2 more cards ready"). ?dev=1 (dev builds) shows every
// card type with loosened thresholds, so the designs can be seen on a small
// archive.
export default function MilestonesScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { dev, only } = useLocalSearchParams<{ dev?: string; only?: string }>();
  const relaxed = __DEV__ && dev === '1';
  const { suggestions: all, isLoading } = useCardSuggestions(relaxed);
  // Dev: ?only=<card type> shows just that design.
  const suggestions = relaxed && only ? all.filter((s) => s.card.type === only) : all;
  const dismissCard = useDismissCard();
  const username = useFirstName();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title={relaxed ? 'Every Card' : 'Ready to Post'} onBack={goBack} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        {isLoading && <ActivityIndicator />}
        {!isLoading && suggestions.length === 0 && (
          <Text variant="label" color="gray" style={styles.empty}>
            Nothing new yet. Keep logging — recaps and milestones show up here.
          </Text>
        )}
        {suggestions.map((suggestion) => (
          <View key={suggestion.key} style={styles.entry}>
            <Text variant="label" style={styles.ask}>
              {suggestion.prompt}
            </Text>
            <Pressable
              style={styles.desk}
              onPress={() =>
                router.push({ pathname: '/milestone/[key]', params: { key: suggestion.key, dev: relaxed ? '1' : undefined } })
              }>
              <View style={styles.deskCard}>
                <MilestoneCard card={suggestion.card} name={username} />
              </View>
            </Pressable>
            <View style={styles.actions}>
              <Pressable
                hitSlop={spacing.sm}
                onPress={() =>
                  router.push({ pathname: '/milestone/[key]', params: { key: suggestion.key, dev: relaxed ? '1' : undefined } })
                }>
                <Text variant="labelBold">Post it</Text>
              </Pressable>
              {!relaxed && (
                <Pressable hitSlop={spacing.sm} onPress={() => dismissCard.mutate(suggestion.key)}>
                  <Text variant="label" color="gray">
                    Not now
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        ))}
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
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  content: {
    gap: spacing.xxxl,
    paddingTop: spacing.lg,
  },
  empty: {
    paddingHorizontal: spacing.md,
  },
  entry: {
    gap: spacing.md,
  },
  ask: {
    paddingHorizontal: spacing.md,
  },
  desk: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    backgroundColor: colors.background.gray50,
  },
  deskCard: {
    transform: [{ rotate: '-0.8deg' }],
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xl,
    paddingHorizontal: spacing.md,
  },
});
