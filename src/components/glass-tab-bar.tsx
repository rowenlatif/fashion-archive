import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type LayoutRectangle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Sheen } from '@/components/sheen';
import { colors, shadows, spacing } from '@/theme';

// Same construction as ViewToggle (grid/calendar), scaled up for a tab bar:
// xs padding on every side and a white pill with a sheen that springs to the
// selected tab. The track itself is real glass — Apple's Liquid Glass on
// iOS 26+, a frosted blur elsewhere — so content shows through as it scrolls.
const hasLiquidGlass = isLiquidGlassAvailable();

const SEGMENT_HEIGHT = 40;
const ICON_SIZE = 20;
const PADDING = spacing.xs;
const SEGMENT_RADIUS = SEGMENT_HEIGHT / 2;
const BAR_RADIUS = SEGMENT_RADIUS + PADDING; // concentric with the pill
const BAR_HEIGHT = SEGMENT_HEIGHT + PADDING * 2;

// Matches ViewToggle's spring so both selectors move the same way.
const SPRING = { damping: 30, stiffness: 160, overshootClamping: true };

// Distance from the bottom of the screen to the bar: fully above the home
// indicator on Face ID iPhones.
function useBarBottom() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, spacing.lg);
}

// How much bottom space a tab screen should leave clear so content and
// floating buttons aren't hidden behind the bar.
export function useTabBarInset() {
  return useBarBottom() + BAR_HEIGHT;
}

// The focused button reports its frame here so the pill can slide to it.
const ActiveFrameContext = createContext<(frame: LayoutRectangle) => void>(() => {});

export function GlassTabBar({ children, style, ...rest }: TabListProps) {
  const bottom = useBarBottom();
  const [ready, setReady] = useState(false);
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  const moveTo = (frame: LayoutRectangle) => {
    if (!ready) {
      // First placement: jump, don't animate in from the left edge.
      x.value = frame.x;
      width.value = frame.width;
      setReady(true);
    } else {
      x.value = withSpring(frame.x, SPRING);
      width.value = withSpring(frame.width, SPRING);
    }
  };

  const pillStyle = useAnimatedStyle(() => ({
    width: width.value,
    transform: [{ translateX: x.value }],
  }));

  return (
    <View style={[styles.wrap, { bottom }]} pointerEvents="box-none">
      <Track>
        <Animated.View style={[styles.pill, pillStyle, !ready && styles.hidden]}>
          <View style={styles.pillClip}>
            <Sheen borderRadius={SEGMENT_RADIUS} />
          </View>
        </Animated.View>
        <ActiveFrameContext.Provider value={moveTo}>
          <View {...rest} style={[styles.row, style]}>
            {children}
          </View>
        </ActiveFrameContext.Provider>
      </Track>
    </View>
  );
}

// The bar's glass: Liquid Glass where available, a light blur otherwise.
// Also used for other bottom bars (an event's RSVP bar).
export function Track({ children }: { children: ReactNode }) {
  return hasLiquidGlass ? (
    <GlassView glassEffectStyle="regular" style={styles.track}>
      {children}
    </GlassView>
  ) : (
    <BlurView intensity={40} tint="light" style={[styles.track, styles.fallbackTrack]}>
      {children}
    </BlurView>
  );
}

type TabBarButtonProps = TabTriggerSlotProps & {
  icon: IconName;
  // Not shown — read out by VoiceOver.
  label: string;
};

export function TabBarButton({ icon, label, isFocused, ...rest }: TabBarButtonProps) {
  const reportActive = useContext(ActiveFrameContext);
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);

  useEffect(() => {
    if (isFocused && frame) reportActive(frame);
    // reportActive is recreated each render of the bar; only re-run when this
    // tab's focus or position actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused, frame]);

  return (
    <Pressable
      {...rest}
      onLayout={(e) => setFrame(e.nativeEvent.layout)}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={styles.segment}>
      <Icon name={icon} size={ICON_SIZE} color={isFocused ? 'black' : 'gray'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    height: BAR_HEIGHT,
  },
  fallbackTrack: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
  },
  track: {
    padding: PADDING,
    borderRadius: BAR_RADIUS,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    height: SEGMENT_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    top: PADDING,
    left: PADDING,
    height: SEGMENT_HEIGHT,
    borderRadius: SEGMENT_RADIUS,
    backgroundColor: colors.button.white65,
    ...shadows.button,
  },
  hidden: {
    opacity: 0,
  },
  // Shadow lives on the pill above; clipping the sheen there too would clip the shadow.
  pillClip: {
    ...StyleSheet.absoluteFill,
    borderRadius: SEGMENT_RADIUS,
    overflow: 'hidden',
  },
});
