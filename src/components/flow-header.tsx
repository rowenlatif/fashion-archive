import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { spacing } from '@/theme';

export type FlowHeaderProps = {
  title: string;
  onBack: () => void;
  // Right-side control, e.g. a small "Next" / "Add New" button.
  action?: ReactNode;
  // Extra control beside the back arrow, e.g. a delete icon.
  leading?: ReactNode;
  // 'center' (most steps) or 'left' (title sits beside the back arrow).
  align?: 'center' | 'left';
};

// Header for the logging/cataloging flows: back chevron, Instrument title,
// optional action. The centered title is positioned independently of the
// side controls so it stays truly centered whatever their widths.
export function FlowHeader({ title, onBack, action, leading, align = 'center' }: FlowHeaderProps) {
  return (
    <View style={styles.row}>
      <Pressable onPress={onBack} hitSlop={spacing.sm} style={styles.back} accessibilityLabel="Back">
        <Icon name="chevron" rotation={90} />
      </Pressable>
      {leading}
      {align === 'left' && <Text variant="title">{title}</Text>}
      {align === 'center' && (
        <View style={styles.centerTitle} pointerEvents="none">
          <Text variant="title">{title}</Text>
        </View>
      )}
      <View style={styles.spacer} />
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 32,
    paddingHorizontal: spacing.md,
  },
  back: {
    width: 38,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTitle: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    flex: 1,
  },
});
