import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { EventTicket } from '@/components/event-ticket';
import { FlowHeader } from '@/components/flow-header';
import { Text } from '@/components/text';
import { EVERYWHERE } from '@/data/event-prefs';
import { eventStatus, sortEvents, useEvents } from '@/data/events';
import { useGoBack } from '@/hooks/use-go-back';
import { colors, spacing } from '@/theme';

// "View all" from Trending: every upcoming event in a city, most RSVPs first.
export default function EventListScreen() {
  const { city = EVERYWHERE } = useLocalSearchParams<{ city?: string }>();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data: events = [], isLoading } = useEvents();
  const list = sortEvents(events)
    .filter((e) => eventStatus(e) !== 'recent' && (city === EVERYWHERE || e.city === city))
    .sort((a, b) => b.goingIds.length - a.goingIds.length);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title={city === EVERYWHERE ? 'Trending' : `Trending in ${city}`} onBack={goBack} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        {!isLoading && list.length === 0 && (
          <Text variant="label" color="gray">
            Nothing coming up yet.
          </Text>
        )}
        {list.map((event) => (
          <EventTicket key={event.id} event={event} width={width - spacing.md * 2} />
        ))}
      </ScrollView>
      <BottomBlur />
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
    paddingBottom: spacing.md,
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
});
