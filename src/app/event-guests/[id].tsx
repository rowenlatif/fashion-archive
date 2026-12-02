import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { Avatar } from '@/components/avatar';
import { FlowHeader } from '@/components/flow-header';
import { FollowButton } from '@/components/follow-button';
import { Text } from '@/components/text';
import { TextToggle } from '@/components/text-toggle';
import { useEvent, useMutualIds } from '@/data/events';
import { displayName, useProfile } from '@/data/profiles';
import { useGoBack } from '@/hooks/use-go-back';
import { useSession } from '@/hooks/use-session';
import { colors, spacing } from '@/theme';

const AVATAR = 40;

// An event's guest list: Going and Maybe, mutuals first.
export default function EventGuestsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data: event } = useEvent(id);
  const { data: mutuals = [] } = useMutualIds();
  const [show, setShow] = useState<'going' | 'maybe'>('going');

  const ids = (event?.rsvps ?? [])
    .filter((r) => r.status === show)
    .map((r) => r.userId)
    .sort((a, b) => Number(mutuals.includes(b)) - Number(mutuals.includes(a)));
  const going = event?.goingIds.length ?? 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title="Guest List" onBack={goBack} />
      </View>
      <View style={styles.toggle}>
        <TextToggle
          options={[
            { value: 'going', label: `Going ${going}` },
            { value: 'maybe', label: `Maybe ${event?.maybeCount ?? 0}` },
          ]}
          value={show}
          onChange={setShow}
        />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        {ids.length === 0 && (
          <Text variant="label" color="gray">
            No one yet.
          </Text>
        )}
        {ids.map((guestId) => (
          <Guest key={guestId} id={guestId} mutual={mutuals.includes(guestId)} me={guestId === session?.user.id} />
        ))}
      </ScrollView>
      <BottomBlur />
    </SafeAreaView>
  );
}

function Guest({ id, mutual, me }: { id: string; mutual: boolean; me: boolean }) {
  const router = useRouter();
  const { data: profile } = useProfile(id);
  return (
    <Pressable style={styles.row} onPress={() => router.push(`/user/${id}`)}>
      <Avatar profile={profile} size={AVATAR} />
      <View style={styles.rowText}>
        <Text variant="label">{profile ? displayName(profile) : ''}</Text>
        <Text variant="mono" color="gray">
          {me ? 'You' : mutual ? 'Mutual' : profile ? `@${profile.handle}` : ''}
        </Text>
      </View>
      {!me && <FollowButton id={id} />}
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
  },
  toggle: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    alignItems: 'flex-start',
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
});
