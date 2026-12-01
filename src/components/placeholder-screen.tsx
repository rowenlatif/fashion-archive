import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

// Stand-in for tabs whose design is still TBD — just a title so it's obvious
// which tab is showing.
export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Text variant="title" style={styles.title}>
        {title}
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  // Same inset as the Library header, so the title doesn't jump between tabs.
  title: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
});
