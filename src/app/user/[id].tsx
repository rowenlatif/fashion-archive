import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { FlowHeader } from '@/components/flow-header';
import { ProfileView } from '@/components/profile-view';
import { useProfile } from '@/data/profiles';
import { useGoBack } from '@/hooks/use-go-back';
import { useSession } from '@/hooks/use-session';
import { colors, spacing } from '@/theme';

// Someone's profile, opened from a post, a follower list or a link.
export default function UserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data: profile } = useProfile(id);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title={profile ? `@${profile.handle}` : ''} onBack={goBack} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        {id && <ProfileView userId={id} isMe={id === session?.user.id} />}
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
    paddingBottom: spacing.sm,
  },
  content: {
    paddingTop: spacing.md,
  },
});
