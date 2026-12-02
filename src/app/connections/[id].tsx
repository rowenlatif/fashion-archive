import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { Avatar } from '@/components/avatar';
import { FollowButton } from '@/components/follow-button';
import { Icon } from '@/components/icon';
import { FlowHeader } from '@/components/flow-header';
import { Text } from '@/components/text';
import { VerifiedBadge } from '@/components/verified-badge';
import { displayName, useConnections, type Connection } from '@/data/profiles';
import { useGoBack } from '@/hooks/use-go-back';
import { useSession } from '@/hooks/use-session';
import { colors, spacing } from '@/theme';

const AVATAR = 40;

// Who follows someone, or who they follow.
export default function ConnectionsScreen() {
  const { id, which = 'followers' } = useLocalSearchParams<{ id: string; which?: Connection }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { data: people = [], isLoading } = useConnections(id, which);
  const { session } = useSession();
  const me = session?.user.id;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title={which === 'followers' ? 'Followers' : 'Following'} onBack={goBack} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        {!isLoading && people.length === 0 && (
          <Text variant="label" color="gray">
            {which === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
          </Text>
        )}
        {people.map((person) => (
          <Pressable key={person.id} style={styles.row} onPress={() => router.push(`/user/${person.id}`)}>
            <Avatar profile={person} size={AVATAR} />
            <View style={styles.rowText}>
              <View style={styles.nameRow}>
                <Text variant="label">{displayName(person)}</Text>
                <VerifiedBadge profile={person} size={12} />
              </View>
              <View style={styles.meta}>
                <Text variant="mono" color="gray">
                  @{person.handle}
                </Text>
                {person.city ? (
                  <View style={styles.city}>
                    <Icon name="location" color="gray" />
                    <Text variant="mono" color="gray">
                      {person.city}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
            {person.id !== me && <FollowButton id={person.id} />}
          </Pressable>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  city: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
