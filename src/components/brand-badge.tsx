import { StyleSheet, View } from 'react-native';

import { Shine } from '@/components/shine';
import { Text } from '@/components/text';
import { colors, radii, spacing } from '@/theme';

// Being a brand is a little special: a black "Brand" tag with a sheen that
// sweeps across it every few seconds, like light on foil.

const BADGE_WIDTH = 56;

export function BrandBadge() {
  return (
    <View style={styles.badge} accessibilityLabel="Brand account">
      <Text variant="mono" color="white">
        Brand
      </Text>
      <Shine width={BADGE_WIDTH} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: BADGE_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.tile,
    backgroundColor: colors.background.black,
    overflow: 'hidden',
  },
});
