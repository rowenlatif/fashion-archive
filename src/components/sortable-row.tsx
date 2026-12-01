import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

const LONG_PRESS_MS = 300;
const SHAKE_DEGREES = 0.8;
const SHAKE_MS = 110;
const LIFT_SCALE = 1.06;
const SPRING = { damping: 22, stiffness: 240 };

type SortableRowProps = {
  ids: string[];
  itemWidth: number;
  itemHeight: number;
  gap: number;
  // Shaking + draggable without the long press (iPhone home-screen style).
  editing: boolean;
  onStartEditing: () => void;
  onReorder: (ids: string[]) => void;
  renderItem: (id: string, index: number) => ReactNode;
};

// A horizontal row whose items can be dragged into a new order. Long-press an
// item to start; while editing, every item shakes and drags immediately.
export function SortableRow({
  ids,
  itemWidth,
  itemHeight,
  gap,
  editing,
  onStartEditing,
  onReorder,
  renderItem,
}: SortableRowProps) {
  const step = itemWidth + gap;
  // Where each id currently sits (its slot index), shared with every item.
  const positions = useSharedValue<Record<string, number>>(Object.fromEntries(ids.map((id, i) => [id, i])));

  useEffect(() => {
    positions.set(Object.fromEntries(ids.map((id, i) => [id, i])));
  }, [ids, positions]);

  return (
    <View style={{ width: ids.length * step - gap, height: itemHeight }}>
      {ids.map((id, index) => (
        <SortableItem
          key={id}
          id={id}
          count={ids.length}
          step={step}
          width={itemWidth}
          height={itemHeight}
          shakeIndex={index}
          positions={positions}
          editing={editing}
          onStartEditing={onStartEditing}
          onDrop={() => {
            const order = positions.get();
            onReorder([...ids].sort((a, b) => order[a] - order[b]));
          }}>
          {renderItem(id, index)}
        </SortableItem>
      ))}
    </View>
  );
}

type SortableItemProps = {
  id: string;
  count: number;
  step: number;
  width: number;
  height: number;
  shakeIndex: number;
  positions: SharedValue<Record<string, number>>;
  editing: boolean;
  onStartEditing: () => void;
  onDrop: () => void;
  children: ReactNode;
};

function SortableItem({
  id,
  count,
  step,
  width,
  height,
  shakeIndex,
  positions,
  editing,
  onStartEditing,
  onDrop,
  children,
}: SortableItemProps) {
  // Position while held; otherwise the item springs to its slot.
  const x = useSharedValue(0);
  const startX = useSharedValue(0);
  const dragging = useSharedValue(false);
  const lift = useSharedValue(1);
  const shake = useSharedValue(0);

  // The home-screen shake while editing; alternate items lean the other way.
  useEffect(() => {
    if (editing) {
      const lean = shakeIndex % 2 === 0 ? SHAKE_DEGREES : -SHAKE_DEGREES;
      shake.set(
        withRepeat(
          withSequence(
            withTiming(lean, { duration: SHAKE_MS, easing: Easing.inOut(Easing.quad) }),
            withTiming(-lean, { duration: SHAKE_MS, easing: Easing.inOut(Easing.quad) }),
          ),
          -1,
          true,
        ),
      );
    } else {
      cancelAnimation(shake);
      shake.set(withTiming(0, { duration: SHAKE_MS }));
    }
  }, [editing, shakeIndex, shake]);

  const pan = Gesture.Pan()
    .activateAfterLongPress(editing ? 0 : LONG_PRESS_MS)
    .onStart(() => {
      // Pick up from the item's current slot.
      const from = positions.get()[id] * step;
      startX.set(from);
      x.set(from);
      dragging.set(true);
      lift.set(withSpring(LIFT_SCALE));
      runOnJS(onStartEditing)();
    })
    .onUpdate((e) => {
      const next = Math.min(Math.max(startX.get() + e.translationX, 0), (count - 1) * step);
      x.set(next);
      // Move into the slot under the item's centre, shifting the others.
      const order = positions.get();
      const from = order[id];
      const to = Math.round(next / step);
      if (to !== from) {
        const updated: Record<string, number> = {};
        for (const key of Object.keys(order)) {
          const slot = order[key];
          if (key === id) updated[key] = to;
          else if (from < to && slot > from && slot <= to) updated[key] = slot - 1;
          else if (from > to && slot >= to && slot < from) updated[key] = slot + 1;
          else updated[key] = slot;
        }
        positions.set(updated);
      }
    })
    .onFinalize(() => {
      if (!dragging.get()) return;
      dragging.set(false);
      lift.set(withSpring(1));
      runOnJS(onDrop)();
    });

  const style = useAnimatedStyle(() => {
    // Others glide to their slots as the held item passes over them.
    const target = positions.get()[id] * step;
    return {
      zIndex: dragging.get() ? 10 : 0,
      transform: [
        { translateX: dragging.get() ? x.get() : withSpring(target, SPRING) },
        { rotate: `${shake.get()}deg` },
        { scale: lift.get() },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.item, { width, height }, style]}>{children}</Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  item: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
