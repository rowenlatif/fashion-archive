import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Icon, type IconColor } from '@/components/icon';

export type AnimatedChevronProps = {
  expanded: boolean;
  color?: IconColor;
};

// Chevron points right when collapsed, down when expanded — animates
// between the two instead of snapping, matching the panel it toggles.
export function AnimatedChevron({ expanded, color }: AnimatedChevronProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(`${expanded ? 0 : 270}deg`, { duration: 180 }) }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Icon name="chevron" color={color} />
    </Animated.View>
  );
}
