import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { GlassSurface } from '@/components/glass-surface';
import { Sheen } from '@/components/sheen';
import { Text } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';

// The grid/calendar toggle's glass track and sliding pill, with words instead
// of icons (Outfits / Pieces).

const SEGMENT_WIDTH = 84;
const SEGMENT_HEIGHT = 24;
const SEGMENT_STEP = SEGMENT_WIDTH + spacing.xs;

type TextToggleProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  // On a gray ground: a solid white selected pill and darker labels, so
  // the choice reads clearly against the glass.
  light?: boolean;
};

export function TextToggle<T extends string>({ options, value, onChange, light = false }: TextToggleProps<T>) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const progress = useSharedValue(index);

  useEffect(() => {
    progress.value = withSpring(index, { damping: 30, stiffness: 160, overshootClamping: true });
  }, [index, progress]);

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * SEGMENT_STEP }],
  }));

  return (
    <GlassSurface shadow="none" contentStyle={styles.row}>
      <Animated.View style={[styles.highlight, light && styles.highlightLight, highlightStyle]}>
        <View style={styles.highlightClip}>
          <Sheen borderRadius={spacing.md} />
        </View>
      </Animated.View>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          style={styles.segment}
          accessibilityRole="tab"
          accessibilityState={{ selected: option.value === value }}>
          <Text variant="mono" color={option.value === value ? 'black' : light ? 'darkGray' : 'gray'}>
            {option.label}
          </Text>
        </Pressable>
      ))}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  // On a gray ground the selected pill is solid white, so it reads clearly.
  highlightLight: {
    backgroundColor: colors.background.white,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
  },
  segment: {
    width: SEGMENT_WIDTH,
    height: SEGMENT_HEIGHT,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlight: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    width: SEGMENT_WIDTH,
    height: SEGMENT_HEIGHT,
    borderRadius: spacing.md,
    backgroundColor: colors.button.white65,
    ...shadows.button,
  },
  // Shadow lives on the pill above; clipping the sheen there too would clip the shadow.
  highlightClip: {
    ...StyleSheet.absoluteFill,
    borderRadius: spacing.md,
    overflow: 'hidden',
  },
});
