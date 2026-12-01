import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { ITEM_COLORS } from '@/data/color-swatches';
import { colors } from '@/theme';

// Small swatch for an item's color label ("Black", "Print"…). Unknown labels
// render nothing rather than a misleading color.
export function ColorDot({ color, size = 10 }: { color: string; size?: number }) {
  const swatch = ITEM_COLORS.find((c) => c.label.toLowerCase() === color.toLowerCase());
  if (!swatch) return null;

  const shape = { width: size, height: size, borderRadius: size / 2 };
  return 'color' in swatch.dot ? (
    <View style={[styles.dot, shape, { backgroundColor: swatch.dot.color }]} />
  ) : (
    <LinearGradient colors={swatch.dot.gradient} style={[styles.dot, shape]} />
  );
}

const styles = StyleSheet.create({
  // Hairline keeps white/cream swatches visible on a white ground.
  dot: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
  },
});
