import { Easing, type EntryAnimationsValues, type ExitAnimationsValues, withTiming } from 'react-native-reanimated';

import { spacing } from '@/theme';

const DURATION = 340;
const EASING = Easing.out(Easing.cubic);

// The "outfit details" pop: grows the panel up into place rather than just
// fading it — starts smaller and lower, then scales/slides up to full size.
export const panelEntering = (_values: EntryAnimationsValues) => {
  'worklet';
  return {
    initialValues: {
      opacity: 0,
      transform: [{ scale: 0.85 }, { translateY: spacing.lg }],
    },
    animations: {
      opacity: withTiming(1, { duration: DURATION, easing: EASING }),
      transform: [
        { scale: withTiming(1, { duration: DURATION, easing: EASING }) },
        { translateY: withTiming(0, { duration: DURATION, easing: EASING }) },
      ],
    },
  };
};

export const panelExiting = (_values: ExitAnimationsValues) => {
  'worklet';
  return {
    initialValues: {
      opacity: 1,
      transform: [{ scale: 1 }, { translateY: 0 }],
    },
    animations: {
      opacity: withTiming(0, { duration: DURATION, easing: EASING }),
      transform: [
        { scale: withTiming(0.85, { duration: DURATION, easing: EASING }) },
        { translateY: withTiming(spacing.lg, { duration: DURATION, easing: EASING }) },
      ],
    },
  };
};
