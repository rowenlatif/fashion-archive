import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import type { PollResults } from '@/data/posts';
import { colors, spacing } from '@/theme';

type PostPollProps = {
  poll: PollResults;
  // The poster always sees live counts; others see results once they vote.
  isOwner: boolean;
  onVote: (optionId: string) => void;
  voting?: boolean;
};

// A post's poll: the prompt and 2–5 options. Tap an option to vote (or change
// your vote while it's open); results show as filled bars with percentages.
export function PostPoll({ poll, isOwner, onVote, voting }: PostPollProps) {
  const showResults = isOwner || poll.myVoteId !== null || poll.closed;

  return (
    <View style={styles.poll}>
      <Text variant="label">{poll.prompt}</Text>
      {poll.options.map((option) => {
        const share = poll.totalVotes > 0 ? option.votes / poll.totalVotes : 0;
        const mine = poll.myVoteId === option.id;
        return (
          <Pressable
            key={option.id}
            style={[styles.option, mine && styles.optionMine]}
            onPress={() => onVote(option.id)}
            disabled={poll.closed || voting}
            accessibilityRole="radio"
            accessibilityState={{ selected: mine }}>
            {showResults && <View style={[styles.bar, { width: `${Math.round(share * 100)}%` }]} />}
            <View style={styles.optionContent}>
              {mine && <Icon name="check" size={12} />}
              <Text variant="label" style={styles.optionLabel} numberOfLines={1}>
                {option.label}
              </Text>
              {showResults && <Text variant="mono">{Math.round(share * 100)}%</Text>}
            </View>
          </Pressable>
        );
      })}
      <Text variant="caption">
        {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'} · {poll.closed ? 'Closed' : closesIn(poll.closesAt)}
      </Text>
    </View>
  );
}

function closesIn(closesAt: string): string {
  const days = Math.ceil((new Date(closesAt).getTime() - Date.now()) / 86_400_000);
  return days <= 1 ? 'Closes today' : `${days} days left`;
}

const styles = StyleSheet.create({
  poll: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: spacing.md,
    backgroundColor: colors.background.gray50,
  },
  option: {
    borderRadius: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
    backgroundColor: colors.background.white,
    overflow: 'hidden',
  },
  optionMine: {
    borderColor: colors.text.black,
  },
  // Result fill behind the label.
  bar: {
    ...StyleSheet.absoluteFill,
    right: undefined,
    backgroundColor: colors.stroke.gray100,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  optionLabel: {
    flex: 1,
  },
});
