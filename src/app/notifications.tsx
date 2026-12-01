import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { Pill } from '@/components/pill';
import { Text } from '@/components/text';
import { profileById, SAMPLE_NOTIFICATIONS, type AppNotification } from '@/data/sample-social';
import { useGoBack } from '@/hooks/use-go-back';
import { colors, spacing } from '@/theme';

const GROUPS: AppNotification['group'][] = ['Today', 'This week', 'Earlier'];
const AVATAR_SIZE = 40;
const DOT_SIZE = 6;

// Icons for notifications that don't come from a person.
const KIND_ICON: Partial<Record<AppNotification['kind'], IconName>> = {
  milestone: 'events',
  event: 'calendar',
};

// Notifications (bell on Feed): likes, comments, follows, event reminders and
// wardrobe milestones, grouped by when they happened. Sample data until
// notifications exist.
export default function NotificationsScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title="Notifications" onBack={goBack} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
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

      {notification.kind === 'follow' && <Pill label="Follow back" onPress={() => {}} />}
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
  message: {
    flex: 1,
  },
  thumbnail: {
    width: 40,
    height: 52,
    backgroundColor: colors.background.placeholder,
  },
});
