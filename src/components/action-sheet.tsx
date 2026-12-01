import { type PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/glass-surface';
import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

export type ActionSheetProps = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title?: string;
  // Called once the sheet has fully animated away — the safe point to present
  // something else (camera, photo picker, another sheet).
  onDismissed?: () => void;
}>;

// Generic modal presentation for a bottom sheet — handles the backdrop and
// slide-up mechanics; content (chip pickers, calendars, option lists) is
// supplied by the caller.
export function ActionSheet({ visible, onClose, title, onDismissed, children }: ActionSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onDismiss={onDismissed}
      statusBarTranslucent>
      {/* Keeps text fields inside the sheet above the keyboard. */}
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <SafeAreaView edges={['bottom']} style={styles.sheetWrap}>
          <GlassSurface shadow="panel" radius={spacing.xl} style={styles.surface} contentStyle={styles.content}>
            <View style={styles.handle} />
            {title && (
              <Text variant="caption" color="gray" style={styles.title}>
                {title}
              </Text>
            )}
            {children}
          </GlassSurface>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.background.blackOverlay,
  },
  sheetWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  // Solid backing under the translucent Gray Glass, so whatever is behind the
  // sheet (e.g. a black button) doesn't show through.
  surface: {
    backgroundColor: colors.background.white,
  },
  content: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  handle: {
    width: 53,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.icons.disabled,
    alignSelf: 'center',
  },
  title: {
    textAlign: 'center',
  },
});
