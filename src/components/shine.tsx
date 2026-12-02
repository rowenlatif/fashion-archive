import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { gradients } from '@/theme';

// A band of light that sweeps across whatever it's placed in, every few
// seconds — like light catching foil. Used sparingly (the Brand tag, the
// "all events" stub) so it stays special. The parent must clip
// (overflow: 'hidden').

const SWEEP_MS = 1100;
const PAUSE_MS = 2600;

export function Shine({ width, band = 28, delay = 0 }: { width: number; band?: number; delay?: number }) {
  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.set(
      withDelay(
        delay,
        withRepeat(withDelay(PAUSE_MS, withTiming(1, { duration: SWEEP_MS, easing: Easing.inOut(Easing.quad) })), -1),
      ),
    );
  }, [sweep, delay]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -band * 2 + sweep.get() * (width + band * 3) }, { skewX: '-20deg' }],
  }));

  return (
    <Animated.View style={[styles.band, { width: band }, style]} pointerEvents="none">
      <LinearGradient
        colors={gradients.foilShine.colors}
        start={gradients.foilShine.start}
        end={gradients.foilShine.end}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    top: -8,
    bottom: -8,
    left: 0,
  },
});
