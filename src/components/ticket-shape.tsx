import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, shadows } from '@/theme';

// The outline of a printed ticket: corners cut inward (reverse-rounded) and
// a pair of half-circle notches where it tears — drawn as one shape, so the
// soft shadow follows every curve.
//   notchAxis 'x': notches on the top and bottom edges, `notchAt` from the left
//     (a long ticket and its stub).
//   notchAxis 'y': notches on the left and right edges, `notchAt` from the top
//     (a tall ticket torn across).

export const TICKET_CORNER = 8;

type TicketShapeProps = {
  notchAxis?: 'x' | 'y';
  notchAt?: number;
  notchRadius?: number;
  corner?: number;
  color?: string;
  // Off for a ticket drawn on a dark background (the RSVP moment).
  shadow?: boolean;
  style?: StyleProp<ViewStyle>;
  onLayout?: (e: LayoutChangeEvent) => void;
  children: ReactNode;
};

export function TicketShape({
  notchAxis = 'x',
  notchAt,
  notchRadius = 7,
  corner = TICKET_CORNER,
  color = colors.ticket.paper,
  shadow = true,
  style,
  onLayout,
  children,
}: TicketShapeProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      style={[shadow && styles.shadow, style]}
      onLayout={(e) => {
        setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });
        onLayout?.(e);
      }}>
      {size.width > 0 && (
        <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={ticketPath(size.width, size.height, corner, notchAxis, notchAt, notchRadius)} fill={color} />
        </Svg>
      )}
      {children}
    </View>
  );
}

// Clockwise from the top-left. Every curve bows into the ticket (sweep 0).
function ticketPath(w: number, h: number, r: number, axis: 'x' | 'y', at: number | undefined, n: number): string {
  const arc = (x: number, y: number, radius: number) => `A ${radius} ${radius} 0 0 0 ${x} ${y}`;
  const notchX = axis === 'x' && at !== undefined;
  const notchY = axis === 'y' && at !== undefined;
  return [
    `M ${r} 0`,
    notchX ? `L ${at! - n} 0 ${arc(at! + n, 0, n)}` : '',
    `L ${w - r} 0 ${arc(w, r, r)}`,
    notchY ? `L ${w} ${at! - n} ${arc(w, at! + n, n)}` : '',
    `L ${w} ${h - r} ${arc(w - r, h, r)}`,
    notchX ? `L ${at! + n} ${h} ${arc(at! - n, h, n)}` : '',
    `L ${r} ${h} ${arc(0, h - r, r)}`,
    notchY ? `L 0 ${at! + n} ${arc(0, at! - n, n)}` : '',
    `L 0 ${r} ${arc(r, 0, r)}`,
    'Z',
  ].join(' ');
}

const styles = StyleSheet.create({
  shadow: {
    ...shadows.ticket,
  },
});
