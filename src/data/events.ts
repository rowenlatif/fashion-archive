import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchProfiles, type Profile } from '@/data/profiles';
import { currentUserId } from '@/lib/current-user';
import { colors } from '@/theme';
import { supabase } from '@/lib/supabase';

// Events hosted by brands (and, later, anyone): shows, pop-ups, parties.

export type ArchiveEvent = {
  id: string;
  hostId: string;
  host: Profile | null;
  title: string;
  startsAt: Date;
  endsAt: Date | null;
  place: string | null;
  city: string | null;
  url: string | null;
  description: string | null;
  dressCode: string | null;
  // A picture for the ticket (brands add one); null: the host's name stands in.
  coverUrl: string | null;
  // The pastel the host picked for the ticket.
  ticketColor: TicketColor;
  // Everyone's answers, newest first (the event's activity).
  rsvps: { userId: string; status: RsvpStatus; at: Date }[];
  // Who's going, and your own answer.
  goingIds: string[];
  maybeCount: number;
  myRsvp: RsvpStatus | null;
};

export type RsvpStatus = 'going' | 'maybe' | 'not';

export type TicketColor = keyof typeof colors.ticketPastels;

// The ticket's card stock and its muted print color.
export function ticketPalette(event: Pick<ArchiveEvent, 'ticketColor'>) {
  return colors.ticketPastels[event.ticketColor] ?? colors.ticketPastels.blush;
}

export const RSVP_LABELS: Record<RsvpStatus, string> = { going: 'Going', maybe: 'Maybe', not: 'Can’t go' };

export type EventStatus = 'now' | 'upcoming' | 'recent';

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  now: 'Happening now',
  upcoming: 'Upcoming',
  recent: 'Recent',
};

// How long after it ends an event still counts as "recent".
const RECENT_DAYS = 30;
const DAY_MS = 86_400_000;

type EventRow = {
  id: string;
  host_id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  place: string | null;
  city: string | null;
  url: string | null;
  description: string | null;
  dress_code: string | null;
  cover_url: string | null;
  ticket_color: TicketColor;
  event_rsvps: { user_id: string; status: RsvpStatus; updated_at: string }[];
};

export function eventStatus(event: ArchiveEvent, now = new Date()): EventStatus {
  const end = event.endsAt ?? event.startsAt;
  if (event.startsAt > now) return 'upcoming';
  if (end >= now) return 'now';
  return 'recent';
}

const EVENT_COLUMNS =
  'id, host_id, title, starts_at, ends_at, place, city, url, description, dress_code, cover_url, ticket_color, event_rsvps(user_id, status, updated_at)';

async function fetchEvents(filter: { hostId?: string; id?: string } = {}): Promise<ArchiveEvent[]> {
  let query = supabase.from('events').select(EVENT_COLUMNS).order('starts_at', { ascending: true });
  if (filter.id) query = query.eq('id', filter.id);
  else if (filter.hostId) query = query.eq('host_id', filter.hostId);
  else query = query.gte('starts_at', new Date(Date.now() - RECENT_DAYS * DAY_MS).toISOString());
  const { data, error } = await query;
  if (error) throw error;
  const rows = data as unknown as EventRow[];
  const me = await currentUserId();
  const hosts = await fetchProfiles(rows.map((r) => r.host_id));
  return rows.map((r) => ({
    id: r.id,
    hostId: r.host_id,
    host: hosts[r.host_id] ?? null,
    title: r.title,
    startsAt: new Date(r.starts_at),
    endsAt: r.ends_at ? new Date(r.ends_at) : null,
    place: r.place,
    city: r.city,
    url: r.url,
    description: r.description,
    dressCode: r.dress_code,
    coverUrl: r.cover_url,
    ticketColor: r.ticket_color ?? 'blush',
    rsvps: r.event_rsvps
      .map((x) => ({ userId: x.user_id, status: x.status, at: new Date(x.updated_at) }))
      .sort((a, b) => b.at.getTime() - a.at.getTime()),
    goingIds: r.event_rsvps.filter((x) => x.status === 'going').map((x) => x.user_id),
    maybeCount: r.event_rsvps.filter((x) => x.status === 'maybe').length,
    myRsvp: r.event_rsvps.find((x) => x.user_id === me)?.status ?? null,
  }));
}

// What's happening now first, then what's coming up (soonest first), then
// recent ones (latest first).
export function sortEvents(events: ArchiveEvent[]): ArchiveEvent[] {
  const rank: Record<EventStatus, number> = { now: 0, upcoming: 1, recent: 2 };
  return [...events].sort((a, b) => {
    const byStatus = rank[eventStatus(a)] - rank[eventStatus(b)];
    if (byStatus !== 0) return byStatus;
    const diff = a.startsAt.getTime() - b.startsAt.getTime();
    return eventStatus(a) === 'recent' ? -diff : diff;
  });
}

// Everyone's events from the last month on (Feed, Events tab), or one host's.
export function useEvents(hostId?: string) {
  return useQuery({ queryKey: ['events', hostId ?? 'all'], queryFn: () => fetchEvents({ hostId }) });
}

export function useEvent(id: string | undefined) {
  return useQuery({
    queryKey: ['events', 'one', id],
    enabled: !!id,
    queryFn: async () => (await fetchEvents({ id })).at(0) ?? null,
  });
}

// "Dec 12" / "Dec 12–14" / "Nov 30 – Dec 2" / "Mar 3, 2027" (en dashes).
export function eventDates(event: ArchiveEvent): string {
  const sameYear = event.startsAt.getFullYear() === new Date().getFullYear();
  const day = (d: Date, withYear: boolean) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) });
  if (!event.endsAt || event.endsAt.toDateString() === event.startsAt.toDateString()) {
    return day(event.startsAt, !sameYear);
  }
  const sameMonth = event.endsAt.getMonth() === event.startsAt.getMonth();
  return sameMonth
    ? `${day(event.startsAt, false)}\u2013${event.endsAt.getDate()}${sameYear ? '' : `, ${event.endsAt.getFullYear()}`}`
    : `${day(event.startsAt, false)} \u2013 ${day(event.endsAt, !sameYear)}`;
}

export function eventTime(event: ArchiveEvent): string {
  return event.startsAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// Going / Maybe / Can't go — tapping your current answer clears it.
export function useSetRsvp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, status }: { eventId: string; status: RsvpStatus | null }) => {
      const me = await currentUserId();
      const { error } = status
        ? await supabase
            .from('event_rsvps')
            .upsert({ event_id: eventId, user_id: me, status, updated_at: new Date().toISOString() })
        : await supabase.from('event_rsvps').delete().eq('event_id', eventId).eq('user_id', me);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });
}

// People you follow who follow you back — whose plans you get to see.
export function useMutualIds() {
  return useQuery({
    queryKey: ['follows', 'mutuals'],
    queryFn: async () => {
      const me = await currentUserId();
      const [following, followers] = await Promise.all([
        supabase.from('follows').select('followee_id').eq('follower_id', me),
        supabase.from('follows').select('follower_id').eq('followee_id', me),
      ]);
      if (following.error) throw following.error;
      if (followers.error) throw followers.error;
      const back = new Set((followers.data ?? []).map((r) => r.follower_id as string));
      return (following.data ?? []).map((r) => r.followee_id as string).filter((id) => back.has(id));
    },
  });
}

// "12pm" / "6:30pm".
export function shortTime(date: Date): string {
  const h = date.getHours() % 12 || 12;
  const m = date.getMinutes();
  return `${h}${m ? `:${String(m).padStart(2, '0')}` : ''}${date.getHours() < 12 ? 'am' : 'pm'}`;
}

// "12" or "12–14" (the days, for a ticket).
export function dayRange(event: ArchiveEvent): string {
  const multi = event.endsAt && event.endsAt.toDateString() !== event.startsAt.toDateString();
  return multi ? `${event.startsAt.getDate()}\u2013${event.endsAt!.getDate()}` : String(event.startsAt.getDate());
}

// "Sat, Dec 12" / "Sat, Dec 12 – Mon, Dec 14".
export function eventDayLabel(event: ArchiveEvent): string {
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const multi = event.endsAt && event.endsAt.toDateString() !== event.startsAt.toDateString();
  return multi ? `${fmt(event.startsAt)} – ${fmt(event.endsAt!)}` : fmt(event.startsAt);
}

// "Prince Street, SoHo · New York".
export function eventPlace(event: ArchiveEvent): string {
  return [event.place, event.city].filter(Boolean).join(', ');
}
