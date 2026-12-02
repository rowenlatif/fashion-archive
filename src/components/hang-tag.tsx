import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, shadows } from '@/theme';

// A paper hang tag: a narrower tab up top with a metal eyelet, shoulders
// curving out into the body, rounded corners. Drawn as one shape so the soft
// shadow follows it; the eyelet is a real hole.

export const TAG_TAB_HEIGHT = 44;
const TAB_SHARE = 0.4;
const TAB_RADIUS = 18;
const SHOULDER = 12;
const CORNER = 16;
const EYELET = 7;
const RING = 3;

export function HangTag({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width: w, height: h } = size;
  const tab = w * TAB_SHARE;
  const tx = (w - tab) / 2;
  const top = TAG_TAB_HEIGHT;
  const eyeY = top * 0.48;
  const d = [
    `M 0 ${top + CORNER}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${CORNER} ${top}`,
    `L ${tx - SHOULDER} ${top}`,
    `A ${SHOULDER} ${SHOULDER} 0 0 0 ${tx} ${top - SHOULDER}`,
    `L ${tx} ${TAB_RADIUS}`,
    `A ${TAB_RADIUS} ${TAB_RADIUS} 0 0 1 ${tx + TAB_RADIUS} 0`,
    `L ${tx + tab - TAB_RADIUS} 0`,
    `A ${TAB_RADIUS} ${TAB_RADIUS} 0 0 1 ${tx + tab} ${TAB_RADIUS}`,
    `L ${tx + tab} ${top - SHOULDER}`,
    `A ${SHOULDER} ${SHOULDER} 0 0 0 ${tx + tab + SHOULDER} ${top}`,
    `L ${w - CORNER} ${top}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${w} ${top + CORNER}`,
    `L ${w} ${h - CORNER}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${w - CORNER} ${h}`,
    `L ${CORNER} ${h}`,
    `A ${CORNER} ${CORNER} 0 0 1 0 ${h - CORNER}`,
    'Z',
    // The eyelet hole.
    `M ${w / 2 - EYELET} ${eyeY}`,
    `A ${EYELET} ${EYELET} 0 1 0 ${w / 2 + EYELET} ${eyeY}`,
    `A ${EYELET} ${EYELET} 0 1 0 ${w / 2 - EYELET} ${eyeY}`,
    'Z',
  ].join(' ');

  return (
    <View style={[styles.shadow, style]} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {w > 0 && (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={d} fill={colors.background.white} fillRule="evenodd" />
          {/* The metal ring around the hole. */}
          <Circle
            cx={w / 2}
            cy={eyeY}
            r={EYELET + RING / 2}
            fill="none"
            stroke={colors.stroke.gray300}
            strokeWidth={RING}
          />
        </Svg>
      )}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    ...shadows.ticket,
  },
  body: {
    paddingTop: TAG_TAB_HEIGHT,
  },
});
