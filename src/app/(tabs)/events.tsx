import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { BottomBlur } from '@/components/bottom-blur';
import { DottedRule } from '@/components/dotted-rule';
import { EventTicket, InfoRow, MiniTicket, PosterTicket, TICKET_WIDTH } from '@/components/event-ticket';
import { useTabBarInset } from '@/components/glass-tab-bar';
import { TicketShape } from '@/components/ticket-shape';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { EVERYWHERE, useEventsCity, useRecentlyViewedEvents } from '@/data/event-prefs';
import { eventDates, eventStatus, ticketPalette, sortEvents, useEvents, useMutualIds, type ArchiveEvent } from '@/data/events';
import { displayName, useMyProfile, useProfile } from '@/data/profiles';
import { colors, spacing } from '@/theme';

const POSTER_SHARE = 0.6;
const TRENDING_PREVIEW = 3;
const FRIEND_AVATAR = 36;
const FRIEND_CARD = 220;
const FRIEND_NOTCH = 16;

// Events home, Partiful-style:
//   the next event you're going to, as a tall ticket in the middle;
//   the rest of your plans;
//   what's trending in your city (Settings › Events city), with View all;
//   where your friends (mutuals) are going;
//   small tickets for events you looked at recently.
export default function EventsScreen() {
  const router = useRouter();
  const tabBarInset = useTabBarInset();
  const { width } = useWindowDimensions();
  const contentWidth = width - spacing.md * 2;
  const { data: me } = useMyProfile();
  const { data: savedCity } = useEventsCity();
  const { data: events = [], isLoading } = useEvents();
  const { data: mutuals = [] } = useMutualIds();
  const { data: viewedIds = [] } = useRecentlyViewedEvents();

  const city = savedCity ?? me?.city ?? EVERYWHERE;
  const inCity = (e: ArchiveEvent) => city === EVERYWHERE || e.city === city;
  const live = sortEvents(events).filter((e) => eventStatus(e) !== 'recent');

  const going = live.filter((e) => e.myRsvp === 'going');
  const next = going[0];
  const plans = live.filter((e) => e !== next && (e.myRsvp === 'going' || e.myRsvp === 'maybe'));
  const trending = live
    .filter((e) => e !== next && !plans.includes(e) && inCity(e))
    .sort((a, b) => b.goingIds.length - a.goingIds.length);
  const friendPlans = live
    .map((e) => ({ event: e, friends: e.goingIds.filter((id) => mutuals.includes(id)) }))
    .filter((f) => f.friends.length > 0);
  // Past events you went to (where fits, hauls and photos get shared).
  const attended = sortEvents(events).filter((e) => eventStatus(e) === 'recent' && e.myRsvp === 'going');
  // One ticket fills the width; several scroll sideways, the next peeking in.
  const rowTicket = (count: number) => (count === 1 ? contentWidth : TICKET_WIDTH);
  const viewed = viewedIds.map((id) => events.find((e) => e.id === id)).filter((e): e is ArchiveEvent => !!e);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text variant="title">Events</Text>
        <Pressable onPress={() => router.push('/event-search')} hitSlop={spacing.md} accessibilityLabel="Search events">
          <Icon name="search" size={18} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + spacing.xxxl }]}>
        {!isLoading && events.length === 0 && (
          <Text variant="label" color="gray">
            Nothing on right now. Brands you follow post their shows and pop-ups here.
          </Text>
        )}

        {next && (
          <View style={styles.hero}>
            <Text variant="mono" color="gray">
              You’re going
            </Text>
            <PosterTicket event={next} width={width * POSTER_SHARE} />
          </View>
        )}

        {plans.length > 0 && (
          <Section title="Your plans">
            <Row>
              {plans.map((event) => (
                <EventTicket key={event.id} event={event} width={rowTicket(plans.length)} />
              ))}
            </Row>
          </Section>
        )}

        <Section
          title={city === EVERYWHERE ? 'Trending' : `Trending in ${city}`}
          action={
            trending.length > TRENDING_PREVIEW ? (
              <Text
                variant="mono"
                color="gray"
                onPress={() => router.push({ pathname: '/event-list', params: { city } })}>
                View all
              </Text>
            ) : undefined
          }>
          {trending.length === 0 ? (
            <Text variant="label" color="gray">
              {city === EVERYWHERE ? 'Nothing coming up yet.' : `Nothing coming up in ${city} yet.`}
            </Text>
          ) : (
            <Row>
              {trending.slice(0, TRENDING_PREVIEW).map((event) => (
                <EventTicket key={event.id} event={event} width={rowTicket(trending.length)} />
              ))}
            </Row>
          )}
        </Section>

        {friendPlans.length > 0 && (
          <Section title="Friends are going">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.friendRow}>
              {friendPlans.map(({ event, friends }) => (
                <FriendPlan
                  key={event.id}
                  event={event}
                  friendIds={friends}
                  onPress={() => router.push(`/event/${event.id}`)}
                />
              ))}
            </ScrollView>
          </Section>
        )}

        {attended.length > 0 && (
          <Section title="You went">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.miniRow}>
              {attended.map((event) => (
                <MiniTicket key={event.id} event={event} />
              ))}
            </ScrollView>
          </Section>
        )}

        {viewed.length > 0 && (
          <Section title="Recently viewed">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.miniRow}>
              {viewed.map((event) => (
                <MiniTicket key={event.id} event={event} />
              ))}
            </ScrollView>
          </Section>
        )}
      </ScrollView>
      <BottomBlur />
    </SafeAreaView>
  );
}

// A sideways row of tickets that runs to the screen edges.
function Row({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text variant="bodyLarge">{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

// A friend's plan, as a small ticket: who's going up top, torn off, then
// the event with its date and place.
function FriendPlan({ event, friendIds, onPress }: { event: ArchiveEvent; friendIds: string[]; onPress: () => void }) {
  const { data: first } = useProfile(friendIds[0]);
  const { data: second } = useProfile(friendIds[1]);
  const others = friendIds.length - 1;
  const [tearAt, setTearAt] = useState<number | undefined>();
  const palette = ticketPalette(event);
  return (
    <Pressable onPress={onPress}>
      <TicketShape
        color={palette.paper}
        notchAxis="y"
        notchAt={tearAt}
        notchRadius={FRIEND_NOTCH / 2}
        style={styles.friendCard}>
        <View style={styles.friendTop}>
          <View style={styles.friendFaces}>
            <Avatar profile={first} size={FRIEND_AVATAR} />
            {second && (
              <View style={styles.friendOverlap}>
                <Avatar profile={second} size={FRIEND_AVATAR} />
              </View>
            )}
          </View>
          <Text variant="label" numberOfLines={2} style={styles.friendWho}>
            <Text variant="labelBold">{first ? displayName(first) : ''}</Text>
            {others > 0 ? ` and ${others} ${others === 1 ? 'other' : 'others'}` : ''}
          </Text>
        </View>
        <View
          style={styles.friendTear}
          onLayout={(e) => setTearAt(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)}>
          <DottedRule color={palette.muted} style={styles.friendRule} />
        </View>
        <View style={styles.friendBottom}>
          <Text variant="body" numberOfLines={1}>
            {event.title}
          </Text>
          <InfoRow icon="calendar" text={eventDates(event)} tint={palette.muted} />
          {event.city ? <InfoRow icon="location" text={event.city} tint={palette.muted} /> : null}
        </View>
      </TicketShape>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  content: {
    gap: spacing.xxxl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  friendRow: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  friendCard: {
    width: FRIEND_CARD,
  },
  friendTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  friendFaces: {
    flexDirection: 'row',
  },
  friendOverlap: {
    marginLeft: -spacing.md,
    borderWidth: 2,
    borderColor: colors.ticket.paper,
    borderRadius: FRIEND_AVATAR,
  },
  friendWho: {
    flex: 1,
  },
  friendTear: {
    height: FRIEND_NOTCH,
    justifyContent: 'center',
  },
  friendRule: {
    marginHorizontal: FRIEND_NOTCH,
  },
  friendBottom: {
    gap: 4,
    padding: spacing.md,
  },
  bleed: {
    marginHorizontal: -spacing.md,
  },
  // Room above and below so the tickets' shadow isn't clipped.
  row: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  miniRow: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
});
