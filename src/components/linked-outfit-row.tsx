import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

export type LinkedOutfitRowProps = {
  image?: ImageSource | number;
  title: string;
  date: string;
  tags: string[];
  onPress?: () => void;
};

// Linked-outfit card (Figma "Linked Outfits" sheet): the full outfit photo on
// the left, shown whole; title, date and occasion stacked on the right.
export function LinkedOutfitRow({ image, title, date, tags, onPress }: LinkedOutfitRowProps) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
      <View style={styles.thumb}>
        {image && <Image source={image} style={styles.image} contentFit="contain" />}
      </View>
      <View style={styles.info}>
        <Text variant="body">{title}</Text>
        <View style={styles.meta}>
          <Icon name="time" />
          <Text variant="mono">{date}</Text>
        </View>
        {tags.length > 0 && (
          <View style={styles.meta}>
            <Icon name="category" />
            <Text variant="mono">{tags.join('  ')}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.tight,
    height: 140,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: spacing.md,
    backgroundColor: colors.background.white,
  },
  // Tall and narrow to suit a full-body photo; contained so nothing is cropped.
  thumb: {
    width: 64,
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
