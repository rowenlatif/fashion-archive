import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode, type Ref } from 'react';
import { StyleSheet, View, type LayoutRectangle, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, Pattern, Rect } from 'react-native-svg';

import { ColorDot } from '@/components/color-dot';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { stickerOf } from '@/data/canvas';
import type { DraftPhoto } from '@/data/outfit-draft';
import { colors, gradients, radii, spacing, typography } from '@/theme';
import type { CanvasSticker, CanvasStyle, ClothingItem, ItemCategory, PieceOffset } from '@/types/domain';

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

// Drag something onto the trash can (bottom middle, shown while dragging)
// to take it off.
const TRASH_SIZE = 44;
const TRASH_REACH = TRASH_SIZE;
const TRASH_HOVER_SCALE = 1.25;

const STICKER_BOX = {
  symbol: { width: 52, height: 52 },
  tag: { width: 92, height: 30 },
  handwritten: { width: 110, height: 44 },
};
const STICKER_TILTS = [-10, 6, -4, 12, -7];
// Pattern spacing on the canvas.
const PATTERN_STEP = 22;
const DOT_RADIUS = 1.4;
const PALETTE_DOT = 14;

type OutfitPreviewProps = {
  photo: DraftPhoto | null;
  items?: ClothingItem[];
  style?: StyleProp<ViewStyle>;
  offsets?: Record<string, PieceOffset>;
  // When given, pieces can be dragged around; called with the new offset.
  onMovePiece?: (id: string, offset: PieceOffset) => void;
  // When given, dragging a piece onto the trash can removes it.
  onRemovePiece?: (id: string) => void;
  // Collage on a blank canvas instead of pieces around a model photo.
  freeform?: boolean;
  // Freeform: background, stickers, palette.
  canvas?: CanvasStyle;
  // When given, stickers can be dragged (and trashed).
  onMoveSticker?: (id: string, x: number, y: number) => void;
  onRemoveSticker?: (id: string) => void;
  // Shown in the middle of an empty canvas (freeform).
  emptyHint?: ReactNode;
  // Reports the canvas's width / height whenever it's laid out.
  onCanvasAspect?: (aspect: number) => void;
  // The canvas view itself — used to snapshot a freeform collage.
  ref?: Ref<View>;
};

// Full-body outfit photo, contained in the available space, with added items
// floating around it — alternating left and right, slightly tilted, like
// cut-outs pinned to a mood board. In freeform there's no photo: pieces and
// stickers are arranged on a canvas with its own color and pattern.
export function OutfitPreview({
  photo,
  items = [],
  style,
  offsets = {},
  onMovePiece,
  onRemovePiece,
  freeform = false,
  canvas,
  onMoveSticker,
  onRemoveSticker,
  emptyHint,
  onCanvasAspect,
  ref,
}: OutfitPreviewProps) {
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);
  // Shared with every draggable: is something being dragged, and is it over the trash?
  const dragging = useSharedValue(0);
  const overTrash = useSharedValue(0);

  // Freeform uses the whole canvas as its frame of reference.
  const rect =
    frame && (freeform ? { width: frame.width, height: frame.height, left: 0, top: 0 } : photoRect(frame, photo));
  const trash = frame && { x: frame.width / 2, y: frame.height - TRASH_SIZE / 2 - spacing.md };
  const style_ = freeform && canvas ? canvas : null;
  const palette = [...new Set(items.map((item) => item.color))].slice(0, 6);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.container, style_ && { backgroundColor: colors.canvas[style_.color] }, style]}
      onLayout={(e) => {
        const layout = e.nativeEvent.layout;
        setFrame(layout);
        if (layout.height > 0) onCanvasAspect?.(layout.width / layout.height);
      }}>
      {style_ && frame && style_.pattern !== 'none' && (
        <CanvasPatternLayer
          pattern={style_.pattern}
          dark={style_.color === 'ink'}
          width={frame.width}
          height={frame.height}
        />
      )}
      {freeform && items.length === 0 && !style_?.stickers.length && emptyHint && (
        <View style={styles.hint}>{emptyHint}</View>
      )}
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
        trash &&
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
            <Draggable
              key={item.id}
              width={size}
              height={size}
              left={left}
              top={top}
              tilt={onLeft ? -TILT_DEGREES : TILT_DEGREES}
              offsetX={offset.x * rect.height}
              offsetY={offset.y * rect.height}
              frame={frame}
              trash={trash}
              dragging={dragging}
              overTrash={overTrash}
              onDrop={
                onMovePiece ? (x, y) => onMovePiece(item.id, { x: x / rect.height, y: y / rect.height }) : undefined
              }
              onTrash={onRemovePiece ? () => onRemovePiece(item.id) : undefined}>
              <Image source={{ uri: item.cutoutImageUrl ?? item.imageUrl }} contentFit="contain" style={styles.fill} />
            </Draggable>
          );
        })}
      {style_ &&
        frame &&
        trash &&
        style_.stickers.map((sticker, i) => (
          <StickerView
            key={sticker.id}
            sticker={sticker}
            tilt={STICKER_TILTS[i % STICKER_TILTS.length]}
            frame={frame}
            trash={trash}
            dragging={dragging}
            overTrash={overTrash}
            dark={style_.color === 'ink'}
            onMove={onMoveSticker}
            onRemove={onRemoveSticker}
          />
        ))}
      {style_?.showPalette && palette.length > 0 && (
        <View style={styles.palette} pointerEvents="none">
          {palette.map((color) => (
            <ColorDot key={color} color={color} size={PALETTE_DOT} />
          ))}
        </View>
      )}
      {trash && (onRemovePiece || onRemoveSticker) && (
        <TrashCan x={trash.x} y={trash.y} dragging={dragging} overTrash={overTrash} />
      )}
    </View>
  );
}

// Grid, dots or ruled lines across the whole canvas.
function CanvasPatternLayer({
  pattern,
  dark,
  width,
  height,
}: {
  pattern: CanvasStyle['pattern'];
  dark: boolean;
  width: number;
  height: number;
}) {
  const ink = dark ? colors.canvasPattern.onDark : colors.canvasPattern.onLight;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id="canvas" width={PATTERN_STEP} height={PATTERN_STEP} patternUnits="userSpaceOnUse">
          {pattern === 'grid' && (
            <>
              <Line x1={0} y1={0} x2={PATTERN_STEP} y2={0} stroke={ink} strokeWidth={1} />
              <Line x1={0} y1={0} x2={0} y2={PATTERN_STEP} stroke={ink} strokeWidth={1} />
            </>
          )}
          {pattern === 'dots' && <Circle cx={PATTERN_STEP / 2} cy={PATTERN_STEP / 2} r={DOT_RADIUS} fill={ink} />}
          {pattern === 'lines' && <Line x1={0} y1={0} x2={PATTERN_STEP} y2={0} stroke={ink} strokeWidth={1} />}
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill="url(#canvas)" />
    </Svg>
  );
}

function StickerView({
  sticker,
  tilt,
  frame,
  trash,
  dragging,
  overTrash,
  dark,
  onMove,
  onRemove,
}: {
  sticker: CanvasSticker;
  tilt: number;
  frame: LayoutRectangle;
  trash: { x: number; y: number };
  dragging: SharedValue<number>;
  overTrash: SharedValue<number>;
  dark: boolean;
  onMove?: (id: string, x: number, y: number) => void;
  onRemove?: (id: string) => void;
}) {
  const def = stickerOf(sticker.kind);
  const box = STICKER_BOX[def.style];
  const left = sticker.x * frame.width - box.width / 2;
  const top = sticker.y * frame.height - box.height / 2;
  return (
    <Draggable
      width={box.width}
      height={box.height}
      left={left}
      top={top}
      tilt={tilt}
      offsetX={0}
      offsetY={0}
      frame={frame}
      trash={trash}
      dragging={dragging}
      overTrash={overTrash}
      resetOnDrop
      onDrop={
        onMove
          ? (x, y) =>
              onMove(sticker.id, (left + box.width / 2 + x) / frame.width, (top + box.height / 2 + y) / frame.height)
          : undefined
      }
      onTrash={onRemove ? () => onRemove(sticker.id) : undefined}>
      <View style={[styles.sticker, def.style === 'tag' && styles.stickerTag]}>
        <Text
          style={
            def.style === 'symbol'
              ? [styles.stickerSymbol, dark && styles.stickerOnDark]
              : def.style === 'handwritten'
                ? [styles.stickerWord, dark && styles.stickerOnDark]
                : styles.stickerTagText
          }>
          {def.text}
        </Text>
      </View>
    </Draggable>
  );
}

type DraggableProps = {
  width: number;
  height: number;
  left: number;
  top: number;
  tilt: number;
  offsetX: number;
  offsetY: number;
  frame: LayoutRectangle;
  trash: { x: number; y: number };
  dragging: SharedValue<number>;
  overTrash: SharedValue<number>;
  // Stickers store an absolute spot, so their drag offset starts fresh.
  resetOnDrop?: boolean;
  onDrop?: (x: number, y: number) => void;
  onTrash?: () => void;
  children: ReactNode;
};

// Something on the canvas. Draggable when `onDrop` is given: it follows the
// finger, lifts slightly, and reports where it was let go — or, let go over
// the trash can, asks to be removed.
function Draggable({
  width,
  height,
  left,
  top,
  tilt,
  offsetX,
  offsetY,
  frame,
  trash,
  dragging,
  overTrash,
  resetOnDrop = false,
  onDrop,
  onTrash,
  children,
}: DraggableProps) {
  const x = useSharedValue(offsetX);
  const y = useSharedValue(offsetY);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const lift = useSharedValue(1);
  const hovering = useSharedValue(0);

  // Follow the stored offset when it changes from outside (e.g. on resize).
  useEffect(() => {
    x.set(offsetX);
    y.set(offsetY);
  }, [offsetX, offsetY, x, y]);

  // Keep at least half of it on the canvas.
  const bounds = {
    minX: -left - width / 2,
    maxX: frame.width - left - width / 2,
    minY: -top - height / 2,
    maxY: frame.height - top - height / 2,
  };
  const canTrash = !!onTrash;

  const pan = Gesture.Pan()
    .enabled(!!onDrop)
    .onBegin(() => {
      startX.set(x.get());
      startY.set(y.get());
      lift.set(withSpring(LIFT_SCALE));
      if (canTrash) dragging.set(withTiming(1, { duration: 150 }));
    })
    .onUpdate((e) => {
      x.set(Math.min(Math.max(startX.get() + e.translationX, bounds.minX), bounds.maxX));
      y.set(Math.min(Math.max(startY.get() + e.translationY, bounds.minY), bounds.maxY));
      if (canTrash) {
        const dx = left + width / 2 + x.get() - trash.x;
        const dy = top + height / 2 + y.get() - trash.y;
        const over = Math.hypot(dx, dy) < TRASH_REACH ? 1 : 0;
        if (over !== hovering.get()) {
          hovering.set(over);
          overTrash.set(withSpring(over));
        }
      }
    })
    .onFinalize(() => {
      lift.set(withSpring(1));
      dragging.set(withTiming(0, { duration: 150 }));
      overTrash.set(withSpring(0));
      if (hovering.get() && onTrash) {
        hovering.set(0);
        runOnJS(onTrash)();
        return;
      }
      if (onDrop) runOnJS(onDrop)(x.get(), y.get());
      if (resetOnDrop) {
        x.set(0);
        y.set(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - hovering.get() * 0.4,
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { rotate: `${tilt}deg` }, { scale: lift.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.piece, { width, height, left, top }, animatedStyle]}>{children}</Animated.View>
    </GestureDetector>
  );
}

// A small round trash can, centered at the bottom; appears while dragging and
// grows when something's over it.
function TrashCan({
  x,
  y,
  dragging,
  overTrash,
}: {
  x: number;
  y: number;
  dragging: SharedValue<number>;
  overTrash: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: dragging.get(),
    transform: [{ scale: (0.8 + dragging.get() * 0.2) * (1 + overTrash.get() * (TRASH_HOVER_SCALE - 1)) }],
  }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: overTrash.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.trash, { left: x - TRASH_SIZE / 2, top: y - TRASH_SIZE / 2 }, style]}>
      <Animated.View style={[styles.trashFill, fillStyle]} />
      <Icon name="trash" size={16} />
    </Animated.View>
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
    overflow: 'hidden',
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
  sticker: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerTag: {
    backgroundColor: colors.background.black,
    borderRadius: radii.tile,
  },
  stickerSymbol: {
    fontSize: 40,
    lineHeight: 48,
    color: colors.text.black,
  },
  stickerWord: {
    ...typography.handwritten,
    fontSize: 32,
    lineHeight: 36,
    color: colors.text.black,
  },
  stickerOnDark: {
    color: colors.text.white,
  },
  stickerTagText: {
    ...typography.ibmBody,
    letterSpacing: 1.5,
    color: colors.text.white,
  },
  // The outfit's colors, as a little swatch strip in the corner.
  palette: {
    position: 'absolute',
    left: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.tile,
    backgroundColor: colors.background.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
  },
  trash: {
    position: 'absolute',
    width: TRASH_SIZE,
    height: TRASH_SIZE,
    borderRadius: TRASH_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
  },
  trashFill: {
    ...StyleSheet.absoluteFill,
    borderRadius: TRASH_SIZE / 2,
    backgroundColor: colors.background.dangerSoft,
  },
});
