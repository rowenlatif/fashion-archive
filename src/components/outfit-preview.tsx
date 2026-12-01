import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View, type LayoutRectangle, type StyleProp, type ViewStyle } from 'react-native';

import type { DraftPhoto } from '@/data/outfit-draft';
import { gradients, spacing } from '@/theme';
import type { ClothingItem, ItemCategory } from '@/types/domain';

// Where each category's piece floats beside the model, as fractions of the
// photo's rendered height: `size` is the box height (pieces are drawn to a
// rough real-world scale against a full-body shot), `y` is the vertical center.
const PLACEMENT: Record<ItemCategory, { size: number; y: number }> = {
  top: { size: 0.16, y: 0.24 },
  outerwear: { size: 0.19, y: 0.38 },
  dress: { size: 0.24, y: 0.36 },
  bottom: { size: 0.2, y: 0.58 },
  accessory: { size: 0.09, y: 0.5 },
  shoes: { size: 0.1, y: 0.86 },
};

// A second piece in the same category sits a little lower so they don't stack.
const SAME_CATEGORY_STEP = 0.1;
// How far a piece overlaps the photo's edge, as a fraction of its own width.
const EDGE_OVERLAP = 0.12;
const TILT_DEGREES = 8;

type OutfitPreviewProps = {
  photo: DraftPhoto | null;
  items?: ClothingItem[];
  style?: StyleProp<ViewStyle>;
};

// Full-body outfit photo, contained in the available space, with added items
// floating around it — alternating left and right, slightly tilted, like
// cut-outs pinned to a mood board. Items are expected to already have their
// background removed (Phase 1: the user uploads a cut-out).
export function OutfitPreview({ photo, items = [], style }: OutfitPreviewProps) {
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);

  const rect = frame && photoRect(frame, photo);

  return (
    <View style={[styles.container, style]} onLayout={(e) => setFrame(e.nativeEvent.layout)}>
      {rect && (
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
          const placement = PLACEMENT[item.category];
          const sameBefore = items.slice(0, index).filter((i) => i.category === item.category).length;
          const size = rect.height * placement.size;
          const centerY = rect.top + rect.height * Math.min(placement.y + sameBefore * SAME_CATEGORY_STEP, 0.92);
          const onLeft = index % 2 === 0;
          const rawLeft = onLeft ? rect.left - size * EDGE_OVERLAP : rect.left + rect.width - size * (1 - EDGE_OVERLAP);
          const left = Math.min(Math.max(rawLeft, spacing.sm), frame.width - size - spacing.sm);

          return (
            <Image
              key={item.id}
              source={{ uri: item.cutoutImageUrl ?? item.imageUrl }}
              contentFit="contain"
              style={[
                styles.piece,
                {
                  width: size,
                  height: size,
                  left,
                  top: centerY - size / 2,
                  transform: [{ rotate: `${onLeft ? -TILT_DEGREES : TILT_DEGREES}deg` }],
                },
              ]}
            />
          );
        })}
    </View>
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
});
