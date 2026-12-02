import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { EventTicket } from '@/components/event-ticket';
import { FlowHeader } from '@/components/flow-header';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { sortEvents, useEvents } from '@/data/events';
import { displayName } from '@/data/profiles';
import { useGoBack } from '@/hooks/use-go-back';
import { colors, radii, spacing, typography } from '@/theme';

// Search events by name, host, place or city.
export default function EventSearchScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data: events = [] } = useEvents();
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const results = needle
    ? sortEvents(events).filter((e) =>
        [e.title, e.host ? displayName(e.host) : '', e.place ?? '', e.city ?? '']
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
    : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title="Search Events" onBack={goBack} />
      </View>
      <View style={styles.search}>
        <Icon name="search" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Shows, pop-ups, brands, cities"
          placeholderTextColor={colors.text.gray}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          style={styles.input}
        />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        {needle.length > 0 && results.length === 0 && (
          <Text variant="label" color="gray">
            No events match “{query.trim()}”.
          </Text>
        )}
        {results.map((event) => (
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
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.tile,
    backgroundColor: colors.background.gray50,
  },
  input: {
    ...typography.satoshiLabel,
    flex: 1,
    paddingVertical: spacing.md,
    color: colors.text.black,
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
  },
});
