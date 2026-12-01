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
import { SourceOptions } from '@/components/source-options';
import { Text } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';

export type FabMenuProps = {
  visible: boolean;
  onClose: () => void;
  onCatalogItem: () => void;
  // "Log an Outfit" asks where the photo comes from, inside this same sheet.
  onLogFromPhotos: () => void;
  onLogFromCamera: () => void;
  onLogFromLink: (url: string) => void;
  // Skip the model photo and arrange pieces as a collage.
  onLogFreeform: () => void;
};

const SPRING = { damping: 30, stiffness: 160, overshootClamping: true };
// Small beat after the modal unmounts before presenting anything else.
const AFTER_HIDE_MS = 100;

// The + menu. Everything happens inside this one sheet — choosing "Log an
// Outfit" swaps its content to Photos / Link / Scan rather than opening a
// second modal (iOS can't reliably present one while another is closing).
export function FabMenu({
  visible,
  onClose,
  onCatalogItem,
  onLogFromPhotos,
  onLogFromCamera,
  onLogFromLink,
  onLogFreeform,
}: FabMenuProps) {
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(visible ? 1 : 0);
  const insets = useSafeAreaInsets();

  // Mount immediately on opening — a render-phase update (React's "adjusting
  // state when a prop changes" pattern) rather than a setState inside the
  // effect below, which only needs to own the animation itself.
  const [page, setPage] = useState<'menu' | 'source'>('menu');
  if (visible && !mounted) {
    setMounted(true);
    setPage('menu');
  }

  // The chosen action runs once the menu is fully gone, so the next screen,
  // camera or picker isn't presented underneath it.
  const pending = useRef<(() => void) | null>(null);

  useEffect(() => {
    const hide = () => {
      setMounted(false);
      const run = pending.current;
      pending.current = null;
      if (run) setTimeout(run, AFTER_HIDE_MS);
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
    pending.current = action;
    onClose();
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
          {page === 'menu' ? (
            <View style={styles.options}>
              <FabMenuOption icon="calendar" label="Log an Outfit" onPress={() => setPage('source')} />
              <FabMenuOption icon="hanger" label="Catalog an Item" onPress={() => select(onCatalogItem)} />
            </View>
          ) : (
            <SourceOptions
              action="Log an outfit"
              onBack={() => setPage('menu')}
              onPhotos={() => select(onLogFromPhotos)}
              onScan={() => select(onLogFromCamera)}
              onLink={(url) => select(() => onLogFromLink(url))}
              onFreeform={() => select(onLogFreeform)}
            />
          )}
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
