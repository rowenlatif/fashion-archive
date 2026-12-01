import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import type { PollResults } from '@/data/posts';
import { colors, shadows, spacing } from '@/theme';

const OPTION_HEIGHT = 32;

type PostPollProps = {
  poll: PollResults;
  // The poster always sees live counts; others see results once they vote.
  isOwner: boolean;
  onVote: (optionId: string) => void;
  voting?: boolean;
};

// A post's poll as an Instagram-style sticker: a frosted card over the photo
// with the question and rounded options. Tap to vote (or change your vote while
// it's open); results fill each option with its share.
export function PostPoll({ poll, isOwner, onVote, voting }: PostPollProps) {
  const showResults = isOwner || poll.myVoteId !== null || poll.closed;

  return (
    <View style={styles.sticker}>
      <Text variant="label" style={styles.prompt}>
        {poll.prompt}
      </Text>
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
            {showResults && <View style={[styles.fillBar, { width: `${Math.round(share * 100)}%` }]} />}
            <View style={styles.optionContent}>
              <Text variant="label" style={styles.optionLabel} numberOfLines={1}>
                {option.label}
              </Text>
              {mine && <Icon name="check" size={12} />}
              {showResults && <Text variant="mono">{Math.round(share * 100)}%</Text>}
            </View>
          </Pressable>
        );
      })}
      <Text variant="caption" style={styles.footer}>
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
  sticker: {
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray100,
    backgroundColor: colors.button.white90,
    ...shadows.pill,
  },
  prompt: {
    textAlign: 'center',
    paddingBottom: spacing.xs,
  },
  option: {
    height: OPTION_HEIGHT,
    borderRadius: OPTION_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
    backgroundColor: colors.background.white,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  optionMine: {
    borderColor: colors.text.black,
  },
  // Result fill behind the label.
  fillBar: {
    ...StyleSheet.absoluteFill,
    right: undefined,
    backgroundColor: colors.stroke.gray100,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  optionLabel: {
    flex: 1,
  },
  footer: {
    textAlign: 'center',
  },
});
