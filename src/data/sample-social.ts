// SAMPLE DATA — placeholders for features that don't exist yet (other
// people's profiles, posts, events and notifications). Search and the
// Notifications screen read from here so their layouts can be built and
// tested now. Replace each export with real queries when those features land.

export type Profile = {
  id: string;
  name: string;
  handle: string;
  bio: string;
};

export type SocialPost = {
  id: string;
  authorId: string;
  caption: string;
  // Without the leading "#".
  tags: string[];
  date: string; // ISO date
};

export type ArchiveEvent = {
  id: string;
  title: string;
  date: string; // ISO date
  location: string;
  tags: string[];
};

export type NotificationKind = 'follow' | 'like' | 'comment' | 'event' | 'milestone';

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  // Who did it (profile id), if anyone — milestones and reminders have none.
  actorId?: string;
  // The rest of the sentence after the actor's name.
  message: string;
  // Relative label, e.g. "2h".
  time: string;
  group: 'Today' | 'This week' | 'Earlier';
  // Shows a post thumbnail on the right.
  hasThumbnail?: boolean;
  unread?: boolean;
};

export const SAMPLE_PROFILES: Profile[] = [
  { id: 'p1', name: 'Mara Chen', handle: 'marachen', bio: 'Vintage tailoring & archive denim' },
  { id: 'p2', name: 'Jules Okafor', handle: 'julesarchive', bio: 'Minimalist capsule, mostly black' },
  { id: 'p3', name: 'Sofia Reyes', handle: 'sofiareyes', bio: 'Thrifted, reworked, rewore' },
  { id: 'p4', name: 'Theo Laurent', handle: 'theol', bio: 'Menswear & loafers' },
];

export const SAMPLE_POSTS: SocialPost[] = [
  { id: 's1', authorId: 'p1', caption: 'Third time wearing this blazer this month', tags: ['vintage', 'tailoring', 'rewear'], date: '2026-11-28' },
  { id: 's2', authorId: 'p2', caption: 'All black, all week', tags: ['minimal', 'capsule', 'allblack'], date: '2026-11-27' },
  { id: 's3', authorId: 'p3', caption: 'Thrifted skirt, styled three ways', tags: ['thrifted', 'vintage', 'stylingchallenge'], date: '2026-11-25' },
  { id: 's4', authorId: 'p4', caption: 'Loafers with everything', tags: ['menswear', 'loafers'], date: '2026-11-20' },
  { id: 's5', authorId: 'p1', caption: 'Packing for Paris', tags: ['travel', 'capsule', 'paris'], date: '2026-11-18' },
];

export const SAMPLE_EVENTS: ArchiveEvent[] = [
  { id: 'e1', title: 'Archive Swap Night', date: '2026-12-06', location: 'Brooklyn, NY', tags: ['swap', 'vintage'] },
  { id: 'e2', title: 'Winter Capsule Challenge', date: '2026-12-10', location: 'Online', tags: ['capsule', 'challenge'] },
  { id: 'e3', title: 'Vintage Market Pop-up', date: '2026-12-14', location: 'Boston, MA', tags: ['vintage', 'market'] },
];

export const SAMPLE_NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', kind: 'like', actorId: 'p1', message: 'liked your outfit "NYC Outing".', time: '2h', group: 'Today', hasThumbnail: true, unread: true },
  { id: 'n2', kind: 'follow', actorId: 'p3', message: 'started following you.', time: '5h', group: 'Today', unread: true },
  { id: 'n3', kind: 'milestone', message: 'You’ve worn your Knee High Boots 5 times. A favorite.', time: '1d', group: 'This week' },
  { id: 'n4', kind: 'comment', actorId: 'p2', message: 'commented: "the boots with this skirt 🖤"', time: '2d', group: 'This week', hasThumbnail: true },
  { id: 'n5', kind: 'event', message: 'Archive Swap Night is this Saturday in Brooklyn.', time: '3d', group: 'This week' },
  { id: 'n6', kind: 'follow', actorId: 'p4', message: 'started following you.', time: '1w', group: 'Earlier' },
];

export function profileById(id: string | undefined): Profile | undefined {
  return SAMPLE_PROFILES.find((p) => p.id === id);
}
