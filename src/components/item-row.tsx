import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ColorDot } from '@/components/color-dot';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';
import type { ClothingItem } from '@/types/domain';

const SELECT_SIZE = 16;
const ACTION_WIDTH = 72;

type ItemRowProps = {
  item: ClothingItem;
  selected?: boolean;
  // Omit to show the card read-only, with no selection marker.
  onPress?: () => void;
  showDivider: boolean;
  // Only passed for items created this session — swipe left to reveal them.
  onEdit?: () => void;
  onDelete?: () => void;
};

// Wardrobe list card (Figma "LO - Card"): photo, title, brand, color swatch,
// and a selection marker — dashed ring when unselected, green check when picked.
export function ItemRow({ item, selected = false, onPress, showDivider, onEdit, onDelete }: ItemRowProps) {
  const row = (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.row, showDivider && styles.divider]}
      accessibilityRole={onPress ? 'checkbox' : undefined}
      accessibilityState={onPress ? { checked: selected } : undefined}>
      <View style={styles.imageBox}>
        <Image source={{ uri: item.cutoutImageUrl ?? item.imageUrl }} style={styles.image} contentFit="contain" />
      </View>
      <View style={styles.body}>
        <View style={styles.text}>
          <Text variant="body">{item.title}</Text>
          {item.brand || item.price !== null ? (
            <Text variant="mono">
              {[item.brand, item.price !== null ? `$${item.price % 1 === 0 ? item.price : item.price.toFixed(2)}` : null]
                .filter(Boolean)
                .join('   ')}
            </Text>
          ) : null}
          <ColorDot color={item.color} />
        </View>
        {onPress &&
          (selected ? (
            <View style={styles.checked}>
              <Icon name="check" size={12} />
            </View>
          ) : (
            <View style={styles.unchecked} />
          ))}
      </View>
    </Pressable>
  );

  if (!onEdit && !onDelete) return row;

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootRight={false}
      renderRightActions={(_progress, _translation, methods) => (
        <View style={styles.actions}>
          {onEdit && (
            <Pressable
              style={[styles.action, styles.editAction]}
              onPress={() => {
                methods.close();
                onEdit();
              }}>
              <Text variant="mono">Edit</Text>
            </Pressable>
          )}
          {onDelete && (
            <Pressable
              style={[styles.action, styles.deleteAction]}
              onPress={() => {
                methods.close();
                onDelete();
              }}>
              <Text variant="mono" color="white">
                Delete
              </Text>
            </Pressable>
          )}
        </View>
      )}>
      {row}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.tight,
    height: 107,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background.white,
  },
  divider: {
    borderBottomWidth: 0.5,
    borderBottomColor: colors.stroke.gray300,
  },
  imageBox: {
    width: 73,
    height: '100%',
    paddingHorizontal: 6,
  },
  image: {
    flex: 1,
  },
  body: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  unchecked: {
    width: SELECT_SIZE,
    height: SELECT_SIZE,
    borderRadius: SELECT_SIZE / 2,
    borderWidth: 0.8,
    borderStyle: 'dashed',
    borderColor: colors.text.gray,
  },
  checked: {
    width: SELECT_SIZE,
    height: SELECT_SIZE,
    borderRadius: SELECT_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent.green,
  },
  actions: {
    flexDirection: 'row',
  },
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editAction: {
    backgroundColor: colors.background.gray50,
  },
  deleteAction: {
    backgroundColor: colors.background.black,
  },
});
