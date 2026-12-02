import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { useTabBarInset } from '@/components/glass-tab-bar';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { useMyProfile } from '@/data/profiles';
import { ProfileView, type ProfileTab } from '@/components/profile-view';
import { useSession } from '@/hooks/use-session';
import { colors, spacing } from '@/theme';

const SIDE = 32;

// Your profile (Profile tab).
export default function ProfileScreen() {
  const router = useRouter();
  const { session } = useSession();
  const tabBarInset = useTabBarInset();
  const userId = session?.user.id;
  const { data: profile } = useMyProfile();
  // ?tab=closet / boards opens straight to that tab.
  const { tab } = useLocalSearchParams<{ tab?: ProfileTab }>();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Your @handle, centered, with settings on the right. */}
      <View style={styles.topBar}>
        <View style={styles.side} />
        <Text variant="title" numberOfLines={1} style={styles.handle}>
          {profile ? `@${profile.handle}` : ''}
        </Text>
        <Pressable
          style={styles.side}
          onPress={() => router.push('/settings')}
          hitSlop={spacing.md}
          accessibilityLabel="Settings">
          <Icon name="settings" size={20} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + spacing.xxxl }]}>
        {userId && <ProfileView key={tab} userId={userId} isMe initialTab={tab} />}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  // Equal sides keep the handle centered.
  side: {
    width: SIDE,
    alignItems: 'flex-end',
  },
  handle: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    paddingTop: spacing.sm,
  },
});
