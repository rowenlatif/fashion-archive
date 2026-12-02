import { StyleSheet, View } from 'react-native';

import { Text, type AppTextProps } from '@/components/text';
import { spacing } from '@/theme';

const TAG_PATTERN = /#[\p{L}\p{N}_]+/gu;

// Caption text with any #tags taken out — they're already saved as the
// post's tags and shown together on the tags line instead.
export function PostCaption({
  caption,
  numberOfLines,
  variant = 'label',
  color,
}: {
  caption: string;
  numberOfLines?: number;
  variant?: AppTextProps['variant'];
  color?: AppTextProps['color'];
}) {
  const text = caption
    .replace(TAG_PATTERN, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
  if (!text) return null;
  return (
    <Text variant={variant} color={color} numberOfLines={numberOfLines}>
      {text}
    </Text>
  );
}

// The post's tags (from the tags field and the caption), quiet gray; each
// opens Search.
export function PostTags({ tags, onPressTag }: { tags: string[]; onPressTag: (tag: string) => void }) {
  if (tags.length === 0) return null;
  return (
    <View style={styles.tags}>
      {tags.map((tag) => (
        <Text key={tag} variant="label" color="gray" onPress={() => onPressTag(`#${tag}`)}>
          #{tag}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.sm,
    rowGap: spacing.xs,
  },
});
