import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/glass-surface';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';

export type FabMenuProps = {
  visible: boolean;
  onClose: () => void;
  onLogOutfit: () => void;
  onCatalogItem: () => void;
  // Fires once the close animation has finished and the menu's modal is gone —
  // the safe moment to present another sheet.
  onDismissed?: () => void;
};

const SPRING = { damping: 30, stiffness: 160, overshootClamping: true };

export function FabMenu({ visible, onClose, onLogOutfit, onCatalogItem, onDismissed }: FabMenuProps) {
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(visible ? 1 : 0);
  const insets = useSafeAreaInsets();

  // Mount immediately on opening — a render-phase update (React's "adjusting
  // state when a prop changes" pattern) rather than a setState inside the
  // effect below, which only needs to own the animation itself.
  if (visible && !mounted) {
    setMounted(true);
  }

  const dismissedRef = useRef(onDismissed);
  useEffect(() => {
    dismissedRef.current = onDismissed;
  }, [onDismissed]);

  useEffect(() => {
    const hide = () => {
      setMounted(false);
      dismissedRef.current?.();
    };
    progress.value = withSpring(visible ? 1 : 0, SPRING, (finished) => {
      if (finished && !visible) runOnJS(hide)();
    });
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 24 }],
  }));

  if (!mounted) return null;

  const select = (action: () => void) => {
    onClose();
    action();
  };

  return (
    <Modal transparent statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View
        style={[styles.sheetWrap, { paddingBottom: insets.bottom + spacing.lg }, sheetStyle]}
        pointerEvents="box-none">
        <GlassSurface shadow="panel" radius={spacing.xl} style={styles.surface} contentStyle={styles.content}>
          <View style={styles.handle} />
          <View style={styles.options}>
            <FabMenuOption icon="calendar" label="Log an Outfit" onPress={() => select(onLogOutfit)} />
            <FabMenuOption icon="hanger" label="Catalog an Item" onPress={() => select(onCatalogItem)} />
          </View>
        </GlassSurface>
      </Animated.View>
    </Modal>
  );
}

type FabMenuOptionProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
};

// Square tile with the icon centered and a serif label beneath — same shape
// as the "… from" source sheet tiles. The squares leave room for imagery later.
function FabMenuOption({ icon, label, onPress }: FabMenuOptionProps) {
  return (
    <Pressable style={styles.option} onPress={onPress}>
      <View style={styles.tile}>
        <Icon name={icon} size={24} />
      </View>
      <Text variant="body">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: colors.background.blackOverlay,
  },
  sheetWrap: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    bottom: 0,
  },
  // Solid backing under the translucent Gray Glass, like the other sheets.
  surface: {
    backgroundColor: colors.background.white,
  },
  content: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
    alignItems: 'center',
  },
  handle: {
    width: 53,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.icons.disabled,
  },
  options: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: spacing.lg,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  tile: {
    alignSelf: 'stretch',
    aspectRatio: 1,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button.white90,
    ...shadows.button,
  },
});
