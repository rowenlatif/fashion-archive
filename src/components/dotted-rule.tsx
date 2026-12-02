import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { colors } from '@/theme';

// A dotted line — every rule on a ticket, a receipt or an event page.
// (A dotted border on just one side draws solid on iOS, so this draws the
// dots itself.) Horizontal by default; `vertical` fills its height.

const DOT = 1.5;
const GAP = 4;

export function DottedRule({
  vertical = false,
  color = colors.stroke.gray300,
  style,
}: {
  vertical?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const [length, setLength] = useState(0);
  return (
    <View
      style={[vertical ? styles.vertical : styles.horizontal, style]}
      onLayout={(e) => setLength(vertical ? e.nativeEvent.layout.height : e.nativeEvent.layout.width)}
      pointerEvents="none">
      {length > 0 && (
        <Svg width={vertical ? DOT : length} height={vertical ? length : DOT}>
          <Line
            x1={DOT / 2}
            y1={DOT / 2}
            x2={vertical ? DOT / 2 : length}
            y2={vertical ? length : DOT / 2}
            stroke={color}
            strokeWidth={DOT}
            strokeLinecap="round"
            strokeDasharray={`0 ${GAP}`}
          />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  horizontal: {
    alignSelf: 'stretch',
    height: DOT,
  },
  vertical: {
    width: DOT,
  },
});
