import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { CardThumb } from '@/components/milestone-card';
import { Text } from '@/components/text';
import { useMySharedEventIds } from '@/data/event-media';
import { eventStatus, useEvents, type ArchiveEvent } from '@/data/events';
import { exampleCover } from '@/data/example-covers';
import { useCardSuggestions, type CardSuggestion } from '@/data/milestones';
import { profileById, SAMPLE_NOTIFICATIONS, type AppNotification } from '@/data/sample-social';
import { useGoBack } from '@/hooks/use-go-back';
import { useFirstName } from '@/lib/display-name';
import { colors, radii, spacing } from '@/theme';

const GROUPS: AppNotification['group'][] = ['Today', 'This week', 'Earlier'];
const AVATAR_SIZE = 40;
const DOT_SIZE = 6;
const CARD_THUMB = 34;

// Icons for notifications that don't come from a person.
const KIND_ICON: Partial<Record<AppNotification['kind'], IconName>> = {
  milestone: 'events',
  event: 'ticket',
};

// Notifications (bell on Feed): likes, comments, follows, event reminders and
// wardrobe milestones, grouped by when they happened. Sample data until
// notifications exist.
export default function NotificationsScreen() {
  const goBack = useGoBack();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const name = useFirstName();
  // Recaps and milestones ready to post come first.
  const { suggestions } = useCardSuggestions();
  // Events you went to recently and haven't shared to yet.
  const { data: events = [] } = useEvents();
  const { data: sharedTo = [] } = useMySharedEventIds();
  const nudges = events.filter((e) => e.myRsvp === 'going' && eventStatus(e) === 'recent' && !sharedTo.includes(e.id));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title="Notifications" onBack={goBack} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        {(nudges.length > 0 || suggestions.length > 0) && (
          <View style={styles.group}>
            <Text variant="bodyLarge">Ready for you</Text>
            {nudges.map((event) => (
              <EventNudge key={event.id} event={event} onPress={() => router.push(`/event/${event.id}`)} />
            ))}
            {suggestions.map((suggestion) => (
              <CardRow
                key={suggestion.key}
                suggestion={suggestion}
                name={name}
                onPress={() => router.push({ pathname: '/milestone/[key]', params: { key: suggestion.key } })}
              />
            ))}
          </View>
        )}
        {GROUPS.map((group) => {
          const items = SAMPLE_NOTIFICATIONS.filter((n) => n.group === group);
          if (items.length === 0) return null;
          return (
            <View key={group} style={styles.group}>
              <Text variant="bodyLarge">{group}</Text>
              {items.map((notification) => (
                <NotificationRow key={notification.id} notification={notification} />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function CardRow({ suggestion, name, onPress }: { suggestion: CardSuggestion; name: string; onPress: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <View style={styles.dotSlot}>
        <View style={styles.dot} />
      </View>
      <View style={[styles.avatar, styles.avatarIcon]}>
        <Icon name="events" />
      </View>
      <Text variant="label" style={styles.message}>
        {suggestion.prompt}
      </Text>
      <View style={styles.cardThumb}>
        <CardThumb card={suggestion.card} name={name} width={CARD_THUMB} />
      </View>
    </Pressable>
  );
}

// "You went to Style That Sticks. Add your fit, haul or photos."
function EventNudge({ event, onPress }: { event: ArchiveEvent; onPress: () => void }) {
  const cover = event.coverUrl ? { uri: event.coverUrl } : exampleCover(event.id);
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <View style={styles.dotSlot}>
        <View style={styles.dot} />
      </View>
      <View style={[styles.avatar, styles.avatarIcon]}>
        <Icon name="ticket" />
      </View>
      <Text variant="label" style={styles.message}>
        You went to <Text variant="labelBold">{event.title}</Text>. Add your fit, haul or photos.
      </Text>
      <View style={styles.cardThumb}>
        {cover ? <Image source={cover} style={styles.coverFill} contentFit="cover" /> : null}
      </View>
    </Pressable>
  );
}

function NotificationRow({ notification }: { notification: AppNotification }) {
  const actor = profileById(notification.actorId);
  const kindIcon = KIND_ICON[notification.kind];

  return (
    <View style={styles.row}>
      <View style={styles.dotSlot}>{notification.unread && <View style={styles.dot} />}</View>

      {actor ? (
        <View style={[styles.avatar, styles.avatarPerson]}>
          <Text variant="label" color="white">
            {actor.name[0]}
          </Text>
        </View>
      ) : (
        <View style={[styles.avatar, styles.avatarIcon]}>
          <Icon name={kindIcon ?? 'bell'} />
        </View>
      )}

      <Text variant="label" style={styles.message}>
        {actor && <Text variant="labelBold">{actor.name} </Text>}
        {notification.message}
        <Text variant="label" color="gray">
          {'  '}
          {notification.time}
        </Text>
      </Text>

      {notification.kind === 'follow' && (
        <Pressable style={styles.followBack} accessibilityRole="button">
          <Text variant="mono" color="white">
            Follow back
          </Text>
        </Pressable>
      )}
      {notification.hasThumbnail && <View style={styles.thumbnail} />}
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
    paddingBottom: spacing.md,
  },
  content: {
    gap: spacing.xl,
    paddingTop: spacing.sm,
  },
  group: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  // Fixed slot so rows stay aligned whether or not they're unread.
  dotSlot: {
    width: DOT_SIZE,
    marginRight: -spacing.xs,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: colors.text.black,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPerson: {
    backgroundColor: colors.background.placeholder,
  },
  avatarIcon: {
    backgroundColor: colors.background.gray50,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
  },
  // Room between the words and the picture or button at the end.
  message: {
    flex: 1,
    marginRight: spacing.md,
  },
  followBack: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.tile,
    backgroundColor: colors.background.black,
  },
  // Same footprint as a post thumbnail: the card on its desk.
  cardThumb: {
    width: 40,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.background.gray50,
  },
  coverFill: {
    width: '100%',
    height: '100%',
  },
  thumbnail: {
    width: 40,
    height: 52,
    backgroundColor: colors.background.placeholder,
  },
});
