import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DottedRule } from '@/components/dotted-rule';
import { TicketShape } from '@/components/ticket-shape';
import { Icon, type IconName } from '@/components/icon';
import { Shine } from '@/components/shine';
import { Text } from '@/components/text';
import { eventDates, shortTime, ticketPalette, type ArchiveEvent } from '@/data/events';
import { exampleCover } from '@/data/example-covers';
import { displayName } from '@/data/profiles';
import { colors, iconSizes, spacing, typography } from '@/theme';

// Events printed as tickets on cream card stock, softly lifted off the page.
// Every rule on a ticket is dotted.
//   EventTicket — the long ticket: picture, then the name and host, a dotted
//     rule, and when / what time / where; past the tear line, a stub printed
//     sideways ("Admit one", or "You're going").
//   PosterTicket — the tall ticket (the event you're going to next, and the
//     top of an event's page), torn off into an "admit one" stub.
//   MiniTicket — a small one (recently viewed).
//   AllEventsStub — the black foil stub at the end of a row.

export const TICKET_WIDTH = 320;
export const TICKET_ASPECT = 0.5;
const PANEL_SHARE = 0.28;
const STUB_SHARE = 0.18;
const NOTCH = 14;
const POSTER_NOTCH = 22;
const MINI_WIDTH = 160;
const ROTATED_LINE = 18;

// The picture (or, with none, the host's name set in white on black).
function Cover({ event, style }: { event: ArchiveEvent; style?: object }) {
  const source = event.coverUrl ? { uri: event.coverUrl } : exampleCover(event.id);
  return (
    <View style={[styles.cover, style]}>
      {source ? (
        <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <Text style={styles.coverName} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6}>
          {event.host ? displayName(event.host) : ''}
        </Text>
      )}
    </View>
  );
}

export function InfoRow({
  icon,
  text,
  muted = false,
  tint,
}: {
  icon: IconName;
  text: string;
  muted?: boolean;
  // A ticket's own muted print color.
  tint?: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={iconSizes.inline} color={muted ? 'gray' : 'black'} tint={tint} />
      <Text
        variant="mono"
        color={muted ? 'gray' : undefined}
        numberOfLines={1}
        style={[styles.infoText, tint ? { color: tint } : null]}>
        {text}
      </Text>
    </View>
  );
}

// Date, time and place, each with its icon.
function Info({ event, place = false }: { event: ArchiveEvent; place?: boolean }) {
  const where = place ? [event.place, event.city].filter(Boolean).join(', ') : event.city;
  return (
    <View style={styles.info}>
      <InfoRow icon="calendar" text={eventDates(event)} />
      <InfoRow icon="time" text={shortTime(event.startsAt)} />
      {where ? <InfoRow icon="location" text={where} /> : null}
    </View>
  );
}

type EventTicketProps = {
  event: ArchiveEvent;
  width?: number;
  // Just the name and host (the Feed row) — the details are a tap away.
  compact?: boolean;
};

export function EventTicket({ event, width = TICKET_WIDTH, compact = false }: EventTicketProps) {
  const router = useRouter();
  const height = width * TICKET_ASPECT;
  const stub = width * STUB_SHARE;
  const along = height - NOTCH * 3;
  const going = event.myRsvp === 'going';
  const palette = ticketPalette(event);

  return (
    <Pressable
      onPress={() => router.push(`/event/${event.id}`)}
      accessibilityRole="button"
      accessibilityLabel={event.title}>
      <TicketShape
        color={palette.paper}
        notchAxis="x"
        notchAt={width - stub}
        notchRadius={NOTCH / 2}
        style={{ width, height }}>
        <View style={[styles.body, { marginRight: stub }]}>
          {/* Compact (Feed): a square picture, to show more of it. */}
          <Cover event={event} style={{ width: compact ? height - spacing.sm * 2 : width * PANEL_SHARE }} />
          <View style={styles.main}>
            <Text variant={compact ? 'bodyLarge' : 'body'} numberOfLines={compact ? 2 : 1}>
              {event.title}
            </Text>
            <Text variant="labelBold" numberOfLines={1}>
              {event.host ? displayName(event.host) : ''}
            </Text>
            {!compact && (
              <>
                <DottedRule color={palette.muted} style={styles.rule} />
                <Info event={event} />
              </>
            )}
          </View>
        </View>

        {/* Tear line. */}
        <View style={[styles.perforation, { right: stub }]}>
          <DottedRule vertical color={palette.muted} style={styles.fillHeight} />
        </View>

        {/* The stub, printed sideways. */}
        <View style={[styles.stub, { width: stub }]}>
          <View
            style={[styles.rotatedBox, { width: along, left: (stub - along) / 2, top: (height - ROTATED_LINE) / 2 }]}>
            <Text
              style={[styles.stubText, compact && styles.stubTextSmall, { color: palette.muted }]}
              numberOfLines={1}>
              {going ? 'You’re going' : 'Admit one'}
            </Text>
          </View>
        </View>
      </TicketShape>
    </Pressable>
  );
}

// Tall: the name and host centered up top, the picture, then torn off below
// it — the date / time / place (or, on the event's page, an "admit one"
// stub with how many are going).
export function PosterTicket({
  event,
  width,
  showInfo = true,
  onPress,
}: {
  event: ArchiveEvent;
  width: number;
  // Off on the event's own page, where the details are listed below.
  showInfo?: boolean;
  onPress?: () => void;
}) {
  const router = useRouter();
  const going = event.myRsvp === 'going';
  const palette = ticketPalette(event);
  // Where the tear runs, so the notches line up with it.
  const [tearAt, setTearAt] = useState<number | undefined>();
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(`/event/${event.id}`))}
      accessibilityRole="button"
      accessibilityLabel={event.title}>
      <TicketShape
        color={palette.paper}
        notchAxis="y"
        notchAt={tearAt}
        notchRadius={POSTER_NOTCH / 2}
        style={[styles.poster, { width }]}>
        <Text
          variant={width < 300 ? 'title' : 'display'}
          style={styles.centered}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
          {event.title}
        </Text>
        <Text variant="labelBold" style={styles.centered}>
          {event.host ? displayName(event.host) : ''}
        </Text>
        <Cover event={event} style={[styles.posterCover, { height: width * 0.62 }]} />

        <View style={styles.tear} onLayout={(e) => setTearAt(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)}>
          <DottedRule color={palette.muted} style={styles.tearLine} />
        </View>

        {showInfo ? (
          <Info event={event} place />
        ) : (
          <View style={styles.admit}>
            <Text style={[styles.admitText, { color: palette.muted }]}>Admit one</Text>
            <Text style={[styles.admitText, { color: palette.muted }]}>
              {going ? 'You’re going' : `${event.goingIds.length} going`}
            </Text>
          </View>
        )}
      </TicketShape>
    </Pressable>
  );
}

export function MiniTicket({ event }: { event: ArchiveEvent }) {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push(`/event/${event.id}`)}>
      <TicketShape color={ticketPalette(event).paper} style={{ width: MINI_WIDTH }}>
        <Cover event={event} style={styles.miniCover} />
        <View style={styles.miniBody}>
          <Text variant="label" numberOfLines={1}>
            {event.title}
          </Text>
          <DottedRule color={ticketPalette(event).muted} style={styles.miniRule} />
          <InfoRow icon="calendar" text={eventDates(event)} />
          {event.city ? <InfoRow icon="location" text={event.city} /> : null}
        </View>
      </TicketShape>
    </Pressable>
  );
}

// A stub at the end of a row of tickets: "All events", in black foil.
export function AllEventsStub({
  height = TICKET_WIDTH * TICKET_ASPECT,
  onPress,
}: {
  height?: number;
  onPress: () => void;
}) {
  const width = height * 0.62;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <TicketShape
        color={colors.ticket.ink}
        notchAxis="y"
        notchAt={height / 2}
        notchRadius={NOTCH / 2}
        style={{ width, height }}>
        <View style={styles.allStub}>
          <Text style={styles.allText}>All{'\n'}events</Text>
          <Icon name="external" color="white" size={iconSizes.row} />
          <Shine width={width} band={34} delay={800} />
        </View>
      </TicketShape>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    flexDirection: 'row',
  },
  cover: {
    margin: spacing.sm,
    marginRight: 0,
    borderRadius: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    backgroundColor: colors.ticket.ink,
  },
  coverName: {
    ...typography.instrumentTitle,
    textAlign: 'center',
    color: colors.text.white,
  },
  // Centered, so the space above the name matches the space under the place.
  main: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  rule: {
    marginVertical: spacing.sm,
  },
  info: {
    gap: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    flexShrink: 1,
  },
  perforation: {
    position: 'absolute',
    top: NOTCH / 2 + 4,
    bottom: NOTCH / 2 + 4,
  },
  fillHeight: {
    flex: 1,
  },
  stub: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
  },
  // Text set sideways along the stub.
  rotatedBox: {
    position: 'absolute',
    height: ROTATED_LINE,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-90deg' }],
  },
  // Light, spaced capitals in gray — printed, not shouted.
  stubText: {
    ...typography.satoshiLabel,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    color: colors.text.gray,
  },
  stubTextSmall: {
    ...typography.ibmBody,
    letterSpacing: 2,
  },
  poster: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  centered: {
    textAlign: 'center',
    color: colors.ticket.ink,
  },
  posterCover: {
    margin: 0,
    marginTop: spacing.sm,
  },
  // The tear runs edge to edge, between the notches.
  tear: {
    height: POSTER_NOTCH,
    justifyContent: 'center',
    marginHorizontal: -spacing.xl,
    marginVertical: spacing.sm,
  },
  tearLine: {
    marginHorizontal: POSTER_NOTCH,
  },
  admit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // "Admit one" and the count, set the same — like the stub's text.
  admitText: {
    ...typography.satoshiLabel,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    color: colors.ticket.ink,
  },
  // Inset from the ticket's top and sides.
  miniCover: {
    height: MINI_WIDTH * 0.6,
    margin: spacing.sm,
    marginRight: spacing.sm,
    marginBottom: spacing.xs,
  },
  miniBody: {
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.md,
    paddingTop: spacing.xs,
  },
  miniRule: {
    marginVertical: spacing.xs,
  },
  // Clips the shine to the stub (inset from the cut corners).
  allStub: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    margin: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  allText: {
    ...typography.instrumentTitle,
    textAlign: 'center',
    color: colors.text.white,
  },
});
