import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { DottedRule } from '@/components/dotted-rule';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { TicketShape } from '@/components/ticket-shape';
import { eventDates, shortTime, ticketPalette, type ArchiveEvent } from '@/data/events';
import { displayName } from '@/data/profiles';
import { colors, iconSizes, spacing, typography } from '@/theme';

// When you RSVP Going: the screen goes to ink, a dotted rule draws across,
// "You're going." rises in serif, a cream ticket slides up and its stub tears
// away — then the date and place settle in underneath. Like the last page of
// a magazine invitation. Tap anywhere to skip.

const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const HOLD_MS = 1600;
// When the last piece (the details) has finished coming in.
const SETTLED_MS = 2850;
const TICKET_W = 230;
const TICKET_H = 112;
const STUB_W = 58;

export function RsvpCelebration({
  event,
  visible,
  onDone,
}: {
  event: ArchiveEvent | null;
  visible: boolean;
  onDone: () => void;
}) {
  const ink = useSharedValue(0);
  const rule = useSharedValue(0);
  const words = useSharedValue(0);
  const ticket = useSharedValue(0);
  const tear = useSharedValue(0);
  const details = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    [ink, rule, words, ticket, tear, details].forEach((v) => v.set(0));
    // In, hold until everything has settled (+ HOLD_MS), out.
    ink.set(
      withSequence(
        withTiming(1, { duration: 320 }),
        withDelay(
          SETTLED_MS - 320 + HOLD_MS,
          withTiming(0, { duration: 420 }, (done) => done && runOnJS(onDone)()),
        ),
      ),
    );
    rule.set(withDelay(260, withTiming(1, { duration: 700, easing: EASE })));
    words.set(withDelay(520, withTiming(1, { duration: 760, easing: EASE })));
    ticket.set(withDelay(980, withTiming(1, { duration: 700, easing: EASE })));
    tear.set(withDelay(1850, withTiming(1, { duration: 520, easing: Easing.out(Easing.back(1.6)) })));
    details.set(withDelay(2250, withTiming(1, { duration: 600, easing: EASE })));
  }, [visible, ink, rule, words, ticket, tear, details, onDone]);

  const screenStyle = useAnimatedStyle(() => ({ opacity: ink.get() }));
  const ruleStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: rule.get() }] }));
  const ticketStyle = useAnimatedStyle(() => ({
    opacity: ticket.get(),
    transform: [{ translateY: 60 * (1 - ticket.get()) }, { rotate: `${-2 * ticket.get()}deg` }],
  }));
  const stubStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: 26 * tear.get() }, { translateY: 10 * tear.get() }, { rotate: `${11 * tear.get()}deg` }],
  }));
  const detailsStyle = useAnimatedStyle(() => ({
    opacity: details.get(),
    transform: [{ translateY: 10 * (1 - details.get()) }],
  }));

  if (!event) return null;
  const palette = ticketPalette(event);

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onDone}>
      <Animated.View style={[styles.screen, screenStyle]}>
        <Pressable style={styles.fill} onPress={onDone} accessibilityLabel="Close">
          <View style={styles.stage}>
            <View style={styles.headline}>
              <Rising progress={words} delay={0}>
                You’re
              </Rising>
              <Rising progress={words} delay={0.25}>
                going.
              </Rising>
            </View>

            <Animated.View style={[styles.rule, ruleStyle]}>
              <DottedRule color={colors.text.gray} />
            </Animated.View>

            {/* The ticket; its stub tears away. */}
            <Animated.View style={[styles.ticket, ticketStyle]}>
              <TicketShape shadow={false} color={palette.paper} style={styles.ticketMain}>
                <Text style={styles.ticketTitle} numberOfLines={2}>
                  {event.title}
                </Text>
                <Text variant="mono">{event.host ? displayName(event.host) : ''}</Text>
              </TicketShape>
              <Animated.View style={stubStyle}>
                <TicketShape shadow={false} color={palette.paper} style={styles.stub}>
                  <View style={styles.stubEdge}>
                    <DottedRule vertical color={palette.muted} style={styles.fillHeight} />
                  </View>
                  {/* Printed sideways, like the stub on every ticket. */}
                  <View style={styles.stubRotated}>
                    <Text style={[styles.stubText, { color: palette.muted }]} numberOfLines={1}>
                      Admit one
                    </Text>
                  </View>
                </TicketShape>
              </Animated.View>
            </Animated.View>

            {/* Date, time, place on one line. */}
            <Animated.View style={[styles.details, detailsStyle]}>
              <Detail icon="calendar" text={eventDates(event)} />
              <Detail icon="time" text={shortTime(event.startsAt)} />
              {event.city ? <Detail icon="location" text={event.city} /> : null}
            </Animated.View>
          </View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

function Detail({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.detail}>
      <Icon name={icon} size={iconSizes.inline} color="white" />
      <Text style={styles.detailText}>{text}</Text>
    </View>
  );
}

// A word that rises out of a mask, staggered by `delay` (0–1 of the run).
function Rising({ progress, delay, children }: { progress: SharedValue<number>; delay: number; children: string }) {
  const style = useAnimatedStyle(() => {
    const t = Math.min(Math.max((progress.get() - delay) / (1 - delay), 0), 1);
    return { opacity: t, transform: [{ translateY: 46 * (1 - t) }] };
  });
  return (
    <View style={styles.mask}>
      <Animated.Text style={[styles.word, style]}>{children}</Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ticket.ink,
  },
  fill: {
    flex: 1,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  headline: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  mask: {
    overflow: 'hidden',
  },
  word: {
    ...typography.instrumentDisplay,
    fontSize: 56,
    lineHeight: 64,
    color: colors.text.white,
  },
  rule: {
    alignSelf: 'stretch',
  },
  ticket: {
    flexDirection: 'row',
    width: TICKET_W + STUB_W,
    height: TICKET_H,
  },
  ticketMain: {
    width: TICKET_W,
    height: TICKET_H,
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  ticketTitle: {
    ...typography.satoshiLabelBold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.ticket.ink,
  },
  stub: {
    width: STUB_W,
    height: TICKET_H,
  },
  stubRotated: {
    position: 'absolute',
    // The full ticket height: any narrower and "ADMIT ONE" truncates to "ADMI…".
    width: TICKET_H,
    height: 18,
    left: (STUB_W - TICKET_H) / 2,
    top: (TICKET_H - 18) / 2,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-90deg' }],
  },
  stubEdge: {
    position: 'absolute',
    left: 0,
    top: 6,
    bottom: 6,
  },
  fillHeight: {
    flex: 1,
  },
  stubText: {
    ...typography.satoshiLabel,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    color: colors.ticket.ink,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  detailText: {
    ...typography.ibmBody,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.text.lightGray,
  },
});
