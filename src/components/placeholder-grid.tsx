import { Image } from 'expo-image';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { colors, spacing } from '@/theme';

// Figma: 134 × 281 tiles in a three-column grid.
const TILE_ASPECT = 134 / 281;
const COLUMNS = 3;
const BANNER_HEIGHT = 185;

export type GridTile = {
  key: string;
  uri: string;
  fit: 'cover' | 'contain';
  // Small marker in the corner, e.g. a collection.
  badge?: IconName;
  onPress: () => void;
};

type PlaceholderGridProps = {
  // Real tiles, shown first; gray placeholders fill out the rows after them.
  tiles?: GridTile[];
  // Minimum number of rows to show.
  rows?: number;
  // A full-width banner above the grid (Search's browse view).
  banner?: boolean;
};

// Three-column grid with thin white dividers: real posts first, then gray
// placeholder tiles standing in until there's more content.
export function PlaceholderGrid({ tiles = [], rows = 3, banner = false }: PlaceholderGridProps) {
  const { width } = useWindowDimensions();
  // Every tile gets the same height (aspect ratio alone would differ for the
  // last column, which has no divider border).
  const tileHeight = width / COLUMNS / TILE_ASPECT;
  const rowCount = Math.max(rows, Math.ceil(tiles.length / COLUMNS));

  return (
    <View>
      {banner && <View style={styles.banner} />}
      {Array.from({ length: rowCount }, (_, r) => (
        <View key={r} style={styles.row}>
          {Array.from({ length: COLUMNS }, (_, c) => {
            const tile = tiles[r * COLUMNS + c];
            const style = [styles.tile, { height: tileHeight }, c < COLUMNS - 1 && styles.divider];
            if (!tile) return <View key={c} style={style} />;
            return (
              <Pressable key={tile.key} style={[style, styles.realTile]} onPress={tile.onPress}>
                <Image source={{ uri: tile.uri }} style={styles.fill} contentFit={tile.fit} />
                {tile.badge && (
                  <View style={styles.badge}>
                    <Icon name={tile.badge} color="white" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    height: BANNER_HEIGHT,
    backgroundColor: colors.background.placeholder,
    borderBottomWidth: 1,
    borderBottomColor: colors.background.white,
  },
  row: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.background.white,
  },
  tile: {
    flex: 1,
    backgroundColor: colors.background.placeholder,
  },
  realTile: {
    backgroundColor: colors.background.gray50,
  },
  divider: {
    borderRightWidth: 1,
    borderRightColor: colors.background.white,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    padding: spacing.xs,
    borderRadius: spacing.sm,
    backgroundColor: colors.background.blackOverlay,
  },
});
