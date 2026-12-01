import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, View, type LayoutRectangle, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import type { DraftPhoto } from '@/data/outfit-draft';
import { gradients, spacing } from '@/theme';
import type { ClothingItem, ItemCategory, PieceOffset } from '@/types/domain';

// Where each category's piece floats beside the model, as fractions of the
// photo's rendered height: `size` is the box height (pieces are drawn to a
// rough real-world scale against a full-body shot), `y` is the vertical center.
const PLACEMENT: Record<ItemCategory, { size: number; y: number }> = {
  top: { size: 0.12, y: 0.24 },
  outerwear: { size: 0.14, y: 0.38 },
  dress: { size: 0.18, y: 0.36 },
  bottom: { size: 0.15, y: 0.58 },
  accessory: { size: 0.07, y: 0.5 },
  shoes: { size: 0.08, y: 0.86 },
};

// Freeform collage: no model to scale against, so pieces start larger, laid
// out in two loose columns (fractions of the canvas height / width).
const FREEFORM_PLACEMENT: Record<ItemCategory, { size: number; y: number }> = {
  top: { size: 0.3, y: 0.2 },
  outerwear: { size: 0.32, y: 0.3 },
  dress: { size: 0.4, y: 0.32 },
  bottom: { size: 0.3, y: 0.58 },
  accessory: { size: 0.18, y: 0.48 },
  shoes: { size: 0.22, y: 0.82 },
};
const FREEFORM_COLUMNS = [0.3, 0.7];

// A second piece in the same category sits a little lower so they don't stack.
const SAME_CATEGORY_STEP = 0.1;
// How far a piece overlaps the photo's edge, as a fraction of its own width.
const EDGE_OVERLAP = 0.12;
const TILT_DEGREES = 8;
// A piece grows a touch while it's being dragged.
const LIFT_SCALE = 1.08;


type OutfitPreviewProps = {
  photo: DraftPhoto | null;
  items?: ClothingItem[];
  style?: StyleProp<ViewStyle>;
  offsets?: Record<string, PieceOffset>;
  // When given, pieces can be dragged around; called with the new offset.
  onMovePiece?: (id: string, offset: PieceOffset) => void;
  // Collage on a blank canvas instead of pieces around a model photo.
  freeform?: boolean;
  // Shown in the middle of an empty canvas (freeform).
  emptyHint?: ReactNode;
  // Reports the canvas's width / height whenever it's laid out.
  onCanvasAspect?: (aspect: number) => void;
  // The canvas view itself — used to snapshot a freeform collage.
  ref?: Ref<View>;
};

// Full-body outfit photo, contained in the available space, with added items
// floating around it — alternating left and right, slightly tilted, like
// cut-outs pinned to a mood board. Items are expected to already have their
// background removed (Phase 1: the user uploads a cut-out).
export function OutfitPreview({
  photo,
  items = [],
  style,
  offsets = {},
  onMovePiece,
  freeform = false,
  emptyHint,
  onCanvasAspect,
  ref,
}: OutfitPreviewProps) {
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);

  // Freeform uses the whole canvas as its frame of reference.
  const rect = frame && (freeform ? { width: frame.width, height: frame.height, left: 0, top: 0 } : photoRect(frame, photo));

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.container, style]}
      onLayout={(e) => {
        const layout = e.nativeEvent.layout;
        setFrame(layout);
        if (layout.height > 0) onCanvasAspect?.(layout.width / layout.height);
      }}>
      {freeform && items.length === 0 && emptyHint && <View style={styles.hint}>{emptyHint}</View>}
      {rect && !freeform && (
        <View style={[styles.photo, rect]}>
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.fill} contentFit="cover" />
          ) : (
            <LinearGradient
              colors={gradients.grayGlass.colors}
              start={gradients.grayGlass.start}
              end={gradients.grayGlass.end}
              style={styles.fill}
            />
          )}
        </View>
      )}
      {rect &&
        frame &&
        items.map((item, index) => {
          const placement = (freeform ? FREEFORM_PLACEMENT : PLACEMENT)[item.category];
          const sameBefore = items.slice(0, index).filter((i) => i.category === item.category).length;
          const size = rect.height * placement.size;
          const centerY = rect.top + rect.height * Math.min(placement.y + sameBefore * SAME_CATEGORY_STEP, 0.92);
          const onLeft = index % 2 === 0;
          const rawLeft = freeform
            ? rect.width * FREEFORM_COLUMNS[index % 2] - size / 2
            : onLeft
              ? rect.left - size * EDGE_OVERLAP
              : rect.left + rect.width - size * (1 - EDGE_OVERLAP);
          const left = Math.min(Math.max(rawLeft, spacing.sm), frame.width - size - spacing.sm);
          const top = centerY - size / 2;
          const offset = offsets[item.id] ?? { x: 0, y: 0 };

          return (
            <Piece
              key={item.id}
              uri={item.cutoutImageUrl ?? item.imageUrl}
              size={size}
              left={left}
              top={top}
              tilt={onLeft ? -TILT_DEGREES : TILT_DEGREES}
              offsetX={offset.x * rect.height}
              offsetY={offset.y * rect.height}
              // Keep at least half the piece on screen.
              bounds={{
                minX: -left - size / 2,
                maxX: frame.width - left - size / 2,
                minY: -top - size / 2,
                maxY: frame.height - top - size / 2,
              }}
              onDrop={
                onMovePiece
                  ? (x, y) => onMovePiece(item.id, { x: x / rect.height, y: y / rect.height })
                  : undefined
              }
            />
          );
        })}
    </View>
  );
}

type PieceProps = {
  uri: string;
  size: number;
  left: number;
  top: number;
  tilt: number;
  offsetX: number;
  offsetY: number;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  onDrop?: (x: number, y: number) => void;
};

// One floating piece. Draggable when `onDrop` is given: it follows the finger,
// lifts slightly, and reports where it was let go.
function Piece({ uri, size, left, top, tilt, offsetX, offsetY, bounds, onDrop }: PieceProps) {
  const x = useSharedValue(offsetX);
  const y = useSharedValue(offsetY);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const lift = useSharedValue(1);

  // Follow the stored offset when it changes from outside (e.g. on resize).
  useEffect(() => {
    x.set(offsetX);
    y.set(offsetY);
  }, [offsetX, offsetY, x, y]);

  const pan = Gesture.Pan()
    .enabled(!!onDrop)
    .onBegin(() => {
      startX.set(x.get());
      startY.set(y.get());
      lift.set(withSpring(LIFT_SCALE));
    })
    .onUpdate((e) => {
      x.set(Math.min(Math.max(startX.get() + e.translationX, bounds.minX), bounds.maxX));
      y.set(Math.min(Math.max(startY.get() + e.translationY, bounds.minY), bounds.maxY));
    })
    .onFinalize(() => {
      lift.set(withSpring(1));
      if (onDrop) runOnJS(onDrop)(x.get(), y.get());
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { rotate: `${tilt}deg` }, { scale: lift.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.piece, { width: size, height: size, left, top }, animatedStyle]}>
        <Image source={{ uri }} contentFit="contain" style={styles.fill} />
      </Animated.View>
    </GestureDetector>
  );
}

// The photo keeps its own aspect ratio inside the container (like
// contentFit="contain"), centered. With no photo yet, a tall placeholder
// matching the Figma proportions stands in.
const PLACEHOLDER_ASPECT = 212 / 588;

function photoRect(frame: LayoutRectangle, photo: DraftPhoto | null) {
  const aspect = photo ? photo.width / photo.height : PLACEHOLDER_ASPECT;
  let height = frame.height;
  let width = height * aspect;
  if (width > frame.width) {
    width = frame.width;
    height = width / aspect;
  }
  return {
    width,
    height,
    left: (frame.width - width) / 2,
    top: (frame.height - height) / 2,
  };
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
  },
  photo: {
    position: 'absolute',
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
  },
  piece: {
    position: 'absolute',
  },
  hint: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
});
