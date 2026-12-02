import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/text';
import { useFollowCounts, useToggleFollow } from '@/data/profiles';
import { colors, radii, spacing } from '@/theme';

// Follow / Following for one person (lists of people).
export function FollowButton({ id }: { id: string }) {
  const { data: counts } = useFollowCounts(id);
  const toggleFollow = useToggleFollow();
  const following = !!counts?.followedByMe;
  return (
    <Pressable
      style={[styles.follow, !following && styles.followFilled]}
      onPress={() => toggleFollow.mutate({ id, follow: !following })}
      disabled={!counts || toggleFollow.isPending}
      accessibilityRole="button">
      <Text variant="mono" color={following ? 'black' : 'white'}>
        {following ? 'Following' : 'Follow'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  follow: {
    minWidth: 84,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
    borderRadius: radii.tile,
  },
  followFilled: {
    backgroundColor: colors.background.black,
    borderColor: colors.background.black,
  },
});
