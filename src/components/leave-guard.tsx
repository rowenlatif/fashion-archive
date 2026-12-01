import { useNavigation } from 'expo-router';
import { usePreventRemove, type NavigationAction } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { spacing } from '@/theme';

type LeaveGuardProps = {
  // Whether leaving should ask first (there's unsaved progress).
  active: boolean;
  // True once the flow finished on purpose (e.g. after posting): leave freely.
  isFinished: () => boolean;
  onSaveDraft: () => Promise<void>;
};

// Leaving a creation flow midway (back button or swipe) asks: Save to drafts
// or Discard. Place it inside the flow's layout, next to its Stack.
export function LeaveGuard({ active, isFinished, onSaveDraft }: LeaveGuardProps) {
  const navigation = useNavigation();
  const [pendingExit, setPendingExit] = useState<NavigationAction | null>(null);
  const [saving, setSaving] = useState(false);

  usePreventRemove(active, ({ data }) => {
    if (isFinished()) navigation.dispatch(data.action);
    else setPendingExit(data.action);
  });

  const leave = () => {
    if (!pendingExit) return;
    const action = pendingExit;
    setPendingExit(null);
    navigation.dispatch(action);
  };

  const onSave = async () => {
    setSaving(true);
    try {
      await onSaveDraft();
      leave();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ActionSheet visible={pendingExit !== null} onClose={() => setPendingExit(null)}>
      <Pressable style={styles.option} onPress={onSave} disabled={saving}>
        <View style={styles.iconBox}>
          <Icon name="bookmark" />
        </View>
        <Text variant="label">{saving ? 'Saving…' : 'Save to drafts'}</Text>
      </Pressable>
      <Pressable style={styles.option} onPress={leave} disabled={saving}>
        <View style={styles.iconBox}>
          <Icon name="trash" color="red" />
        </View>
        <Text variant="label" color="red">
          Discard
        </Text>
      </Pressable>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  // Same width for every icon, so the labels line up.
  iconBox: {
    width: 12,
    alignItems: 'center',
  },
});
