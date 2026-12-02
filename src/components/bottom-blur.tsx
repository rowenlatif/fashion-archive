import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { gradients, spacing } from '@/theme';

const HEIGHT = spacing.huge + spacing.xxxl;
// Thin blur layers, each shorter than the last: the blur builds up toward the
// bottom instead of starting at one hard edge.
const LAYERS = [1, 0.75, 0.5, 0.25];
const LAYER_INTENSITY = 4;

// Pinned over the bottom of the screen (a sibling of the scroll view, not
// inside it) so content scrolls underneath, softly blurring and fading out.
export function BottomBlur() {
  return (
    <View style={styles.wrap} pointerEvents="none">
      {LAYERS.map((fraction) => (
        <BlurView
          key={fraction}
          intensity={LAYER_INTENSITY}
          tint="light"
          style={[styles.layer, { height: HEIGHT * fraction }]}
        />
      ))}
      <LinearGradient
        colors={gradients.bottomFade.colors}
        locations={gradients.bottomFade.locations}
        start={gradients.bottomFade.start}
        end={gradients.bottomFade.end}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: HEIGHT,
  },
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
