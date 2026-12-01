import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';

export type LinkedItemPreviewProps = {
  image?: ImageSource | number;
  label: string;
  // With several pieces shown side by side, the one being browsed.
  selected?: boolean;
  onPress?: () => void;
};

// Small piece thumbnail with its name beneath (Figma "Linked Outfits" sheet).
export function LinkedItemPreview({ image, label, selected = true, onPress }: LinkedItemPreviewProps) {
  return (
    <Pressable style={styles.container} onPress={onPress} disabled={!onPress}>
      <View style={styles.imageWrap}>
        {image && <Image source={image} style={styles.image} contentFit="contain" />}
      </View>
      <Text variant="mono" color={selected ? 'black' : 'gray'} style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 6,
    maxWidth: 120,
  },
  imageWrap: {
    width: 68,
    height: 58,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  label: {
    textAlign: 'center',
  },
});
