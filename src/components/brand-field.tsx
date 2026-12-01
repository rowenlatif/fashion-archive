import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { suggestBrands } from '@/data/brands';
import { colors, spacing, typography } from '@/theme';

const BLUR_HIDE_MS = 150;

type BrandFieldProps = {
  value: string;
  onChange: (brand: string) => void;
  // Brands already used in the wardrobe — suggested ahead of the known list.
  userBrands: string[];
};

// Brand input with autocomplete: as the user types, matching brands drop down
// beneath the row (their own first). Tapping one fills it in; any brand can
// still be typed freely.
export function BrandField({ value, onChange, userBrands }: BrandFieldProps) {
  const [focused, setFocused] = useState(false);
  const suggestions = focused ? suggestBrands(value, userBrands) : [];

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Icon name="category" />
        <TextInput
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          // Brief delay so a tap on a suggestion lands before the list hides.
          onBlur={() => setTimeout(() => setFocused(false), BLUR_HIDE_MS)}
          placeholder="Brand"
          placeholderTextColor={colors.text.gray}
          style={styles.input}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
        />
      </View>
      {suggestions.length > 0 && (
        <View style={styles.suggestions}>
          {suggestions.map((brand) => (
            <Pressable
              key={brand}
              style={styles.suggestion}
              onPress={() => {
                onChange(brand);
                setFocused(false);
              }}>
              <Highlighted text={brand} query={value} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

// The typed part in black, the rest of the suggestion in gray.
function Highlighted({ text, query }: { text: string; query: string }) {
  const start = text.toLowerCase().indexOf(query.trim().toLowerCase());
  if (start < 0 || !query.trim()) {
    return <Text variant="label">{text}</Text>;
  }
  const end = start + query.trim().length;
  return (
    <Text variant="label" color="gray">
      {text.slice(0, start)}
      <Text variant="label">{text.slice(start, end)}</Text>
      {text.slice(end)}
    </Text>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
  },
  input: {
    ...typography.satoshiLabel,
    flex: 1,
    color: colors.text.black,
    paddingVertical: spacing.sm,
  },
  // Indented to line up with the typed text, past the icon.
  suggestions: {
    paddingLeft: spacing.xl,
    paddingBottom: spacing.sm,
  },
  suggestion: {
    paddingVertical: spacing.sm,
  },
});
