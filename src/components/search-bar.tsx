import type { Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { colors, spacing, typography } from '@/theme';

type SearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onFocus?: () => void;
  onSubmitEditing?: () => void;
  inputRef?: Ref<TextInput>;
  style?: StyleProp<ViewStyle>;
};

// Gray search field with a filter icon (Figma "Search bar"). Filtering by
// finer detail (neckline, sleeve…) arrives in Phase 2 — the icon is a placeholder.
export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  onFocus,
  onSubmitEditing,
  inputRef,
  style,
}: SearchBarProps) {
  return (
    <View style={[styles.bar, style]}>
      <View style={styles.field}>
        <Icon name="search" color="gray" />
        <TextInput
          ref={inputRef}
          value={value}
          onFocus={onFocus}
          onSubmitEditing={onSubmitEditing}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.text.gray}
          style={styles.input}
          returnKeyType="search"
          autoCorrect={false}
        />
      </View>
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText('')} hitSlop={spacing.sm} accessibilityLabel="Clear search">
          <Icon name="close" size={10} color="gray" />
        </Pressable>
      )}
      <Icon name="filter" color="gray" />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginHorizontal: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: spacing.xs,
    backgroundColor: colors.background.gray50,
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  input: {
    ...typography.satoshiLabel,
    flex: 1,
    padding: 0,
    color: colors.text.black,
  },
});
