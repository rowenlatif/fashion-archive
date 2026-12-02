import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Chip } from '@/components/chip';
import { BrandBadge } from '@/components/brand-badge';
import { EventTicket } from '@/components/event-ticket';
import { ClosetFilterSheet } from '@/components/closet-filter-sheet';
import { Icon } from '@/components/icon';
import { Pill } from '@/components/pill';
import { PostMasonry } from '@/components/post-masonry';
import { PostMenu } from '@/components/post-menu';
import { Text } from '@/components/text';
import { TextToggle } from '@/components/text-toggle';
import { VerifiedBadge } from '@/components/verified-badge';
import { useBoards, useCreateBoard, BOARD_TITLE_MAX, type BoardSummary } from '@/data/boards';
import {
  NO_FILTERS,
  activeFilterCount,
  filterItems,
  filterOptions,
  filterOutfits,
  type ClosetFilters,
  type ClosetShow,
} from '@/data/closet-filters';
import { monthName } from '@/data/card-types';
import { sortEvents, useEvents } from '@/data/events';
import { useItemsOf } from '@/data/items';
import { useOutfitsOf } from '@/data/outfits';
import { usePostsBy, useToggleLike, type Post } from '@/data/posts';
import { displayName, useFollowCounts, useProfile, useToggleFollow } from '@/data/profiles';
import { errorMessage } from '@/lib/error-message';
import { shareLink } from '@/lib/share-link';
import { colors, iconSizes, radii, spacing } from '@/theme';
import { CATEGORY_LABELS, type ClothingItem, type ItemCategory, type Outfit } from '@/types/domain';

// A profile, yours or someone else's (the same layout either way):
//   who you are — picture, name, @handle, city, bio and counts;
//   then three tabs — Posts (pinned first), Closet (outfits and pieces, with
//     filters; who sees each is set in its editor) and Boards (Saved, curated
//     and shared boards).

const AVATAR = 72;
const CLOSET_COLUMNS = 3;
const TAB_BODY_MIN = 480;
const CLOSET_ASPECT = 0.7;
const FILTER_BADGE = 18;
const BOARD_COLUMNS = 2;

export type ProfileTab = 'posts' | 'closet' | 'events' | 'boards';
type Tab = ProfileTab;
const BRAND_TABS: { key: Tab; label: string }[] = [
  { key: 'posts', label: 'Posts' },
  { key: 'closet', label: 'Pieces' },
  { key: 'events', label: 'Events' },
  { key: 'boards', label: 'Lookbooks' },
];
const TABS: { key: Tab; label: string }[] = [
  { key: 'posts', label: 'Posts' },
  { key: 'closet', label: 'Closet' },
  { key: 'boards', label: 'Lookbooks' },
];

export function ProfileView({
  userId,
  isMe,
  initialTab = 'posts',
}: {
  userId: string;
  isMe: boolean;
  initialTab?: Tab;
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const contentWidth = width - spacing.md * 2;
  const [tab, setTab] = useState<Tab>(initialTab);
  const [menuFor, setMenuFor] = useState<Post | null>(null);

  const { data: profile } = useProfile(userId);
  const { data: counts } = useFollowCounts(userId);
  const { data: posts = [] } = usePostsBy(userId);
  const { data: outfits = [] } = useOutfitsOf(userId);
  const { data: items = [] } = useItemsOf(userId);
  const toggleFollow = useToggleFollow();
  // Brands show their pieces and lookbooks rather than a personal closet.
  const isBrand = profile?.kind === 'brand';
  const like = useToggleLike();

  const openConnections = (which: 'followers' | 'following') =>
    router.push({ pathname: '/connections/[id]', params: { id: userId, which } });

  return (
    <View style={styles.page}>
      {/* Who you are */}
      <View style={styles.header}>
        <Avatar profile={profile} size={AVATAR} />
        <View style={styles.counts}>
          {isBrand ? (
            <Count value={posts.length} label={posts.length === 1 ? 'post' : 'posts'} />
          ) : (
            <Count value={outfits.length} label={outfits.length === 1 ? 'look' : 'looks'} />
          )}
          <Count value={counts?.followers ?? 0} label="followers" onPress={() => openConnections('followers')} />
          <Count value={counts?.following ?? 0} label="following" onPress={() => openConnections('following')} />
        </View>
      </View>
      <View style={styles.identity}>
        <View style={styles.nameRow}>
          <Text variant="labelMedium">{profile ? displayName(profile) : ' '}</Text>
          <VerifiedBadge profile={profile} size={16} />
        </View>
        {/* The @handle is in the header above. */}
        <View style={styles.metaRow}>
          {isBrand && <BrandBadge />}
          {profile?.city ? (
            <View style={styles.city}>
              <Icon name="location" color="gray" />
              <Text variant="mono" color="gray">
                {profile.city}
              </Text>
            </View>
          ) : null}
        </View>
        {profile?.bio ? (
          <Text variant="label">{profile.bio}</Text>
        ) : isMe ? (
          <Text variant="label" color="gray" onPress={() => router.push('/profile/edit')}>
            Add a line about your style
          </Text>
        ) : null}
      </View>

      <View style={styles.actions}>
        {isMe ? (
          <ProfileButton label="Edit profile" onPress={() => router.push('/profile/edit')} />
        ) : (
          <ProfileButton
            label={counts?.followedByMe ? 'Following' : 'Follow'}
            filled={!counts?.followedByMe}
            onPress={() => toggleFollow.mutate({ id: userId, follow: !counts?.followedByMe })}
          />
        )}
        {isBrand && profile?.website ? (
          <ProfileButton label="Visit site" onPress={() => Linking.openURL(profile.website!)} />
        ) : (
          <ProfileButton
            label="Share profile"
            onPress={() => profile && shareLink(`${displayName(profile)} on Archive`, `/user/${userId}`)}
          />
        )}
      </View>

      {/* Posts · Closet · Boards */}
      <View style={styles.tabs}>
        {(isBrand ? BRAND_TABS : TABS).map((t) => (
          <Pressable
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.key }}>
            <Text variant="label" color={tab === t.key ? 'black' : 'gray'}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* What the tab shows, on a light gray ground. */}
      <View style={styles.tabBody}>
        {tab === 'posts' &&
          (posts.length > 0 ? (
            <PostMasonry
              posts={posts}
              width={contentWidth}
              onPress={(post) => router.push({ pathname: '/post/[id]', params: { id: post.id, by: userId } })}
              onMore={setMenuFor}
              onLike={(post) => like.mutate({ postId: post.id, liked: !post.likedByMe })}
            />
          ) : (
            <Empty text={isMe ? 'Posts you share show up here. Pin up to three to the top.' : 'No posts yet.'} />
          ))}
        {tab === 'closet' && (
          <Closet outfits={outfits} items={items} isMe={isMe} width={contentWidth} piecesOnly={isBrand} />
        )}
        {tab === 'events' && <HostedEvents hostId={userId} width={contentWidth} />}
        {tab === 'boards' && <Boards userId={userId} isMe={isMe} width={contentWidth} />}
      </View>

      <PostMenu post={menuFor} isOwner={isMe} onClose={() => setMenuFor(null)} />
    </View>
  );
}

function Count({ value, label, onPress }: { value: number; label: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.count} onPress={onPress} disabled={!onPress}>
      <Text variant="bodyLarge">{value}</Text>
      <Text variant="mono" color="gray">
        {label}
      </Text>
    </Pressable>
  );
}

function ProfileButton({ label, filled = false, onPress }: { label: string; filled?: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.button, filled && styles.buttonFilled]} onPress={onPress} accessibilityRole="button">
      <Text variant="label" color={filled ? 'white' : 'black'}>
        {label}
      </Text>
    </Pressable>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <Text variant="label" color="gray" style={styles.empty}>
      {text}
    </Text>
  );
}

// ---------- closet ----------

function Closet({
  outfits,
  items,
  isMe,
  width,
  piecesOnly = false,
}: {
  outfits: Outfit[];
  items: ClothingItem[];
  isMe: boolean;
  width: number;
  // Brands: just their pieces, no outfits toggle.
  piecesOnly?: boolean;
}) {
  const router = useRouter();
  const [show, setShow] = useState<ClosetShow>(piecesOnly ? 'items' : 'outfits');
  // Pieces: category pills; everything else (and outfits' filters) from the filter icon.
  const [filters, setFilters] = useState<ClosetFilters>(NO_FILTERS);
  const [filtering, setFiltering] = useState(false);
  const { category } = filters;
  const setCategory = (value: ItemCategory | null) => setFilters((f) => ({ ...f, category: value }));
  const cell = (width - spacing.sm * (CLOSET_COLUMNS - 1)) / CLOSET_COLUMNS;

  const { categories } = filterOptions(items, outfits);
  const active = activeFilterCount(filters, show);
  const outfitChips = [
    filters.occasion && { key: 'occasion' as const, label: filters.occasion },
    filters.color && { key: 'color' as const, label: filters.color },
    filters.month && { key: 'month' as const, label: `${monthName(filters.month)} ${filters.month.slice(0, 4)}` },
  ].filter((c): c is { key: 'occasion' | 'color' | 'month'; label: string } => !!c);

  const list =
    show === 'outfits'
      ? filterOutfits(outfits, filters).map((o) => ({
          id: o.id,
          uri: o.photoUrl,
          onPress: () => router.push(`/outfit/${o.id}`),
        }))
      : filterItems(items, filters).map((i) => ({
          id: i.id,
          uri: i.cutoutImageUrl ?? i.imageUrl,
          onPress: () => router.push(`/item/${i.id}`),
        }));

  return (
    <View style={styles.section}>
      <View style={styles.closetBar}>
        {piecesOnly ? (
          <Text variant="label">Pieces</Text>
        ) : (
          <TextToggle
            options={[
              { value: 'outfits', label: `Outfits ${outfits.length}` },
              { value: 'items', label: `Pieces ${items.length}` },
            ]}
            value={show}
            onChange={setShow}
            light
          />
        )}
        <View style={styles.closetTools}>
          {/* With filters on: how many match (none: the grid says so). */}
          {active > 0 && list.length > 0 && (
            <Text variant="mono" color="gray">
              {list.length === 1 ? '1 match' : `${list.length} matches`}
            </Text>
          )}
          <Pressable
            style={styles.filterButton}
            onPress={() => setFiltering(true)}
            hitSlop={spacing.sm}
            accessibilityLabel={active ? `Filters, ${active} on` : 'Filters'}>
            <Icon name="filter" size={14} />
            {active > 0 && (
              <View style={styles.filterBadge}>
                <Text variant="mono" color="white">
                  {active}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* Outfits: only the filters you've chosen, each removable. Pieces: the categories. */}
      {show === 'outfits' ? (
        outfitChips.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {outfitChips.map((chip) => (
              <Chip
                key={chip.key}
                label={chip.label}
                selected
                onRemove={() => setFilters((f) => ({ ...f, [chip.key]: null }))}
              />
            ))}
          </ScrollView>
        )
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Pill label="All" soft selected={category === null} onPress={() => setCategory(null)} />
          {categories.map((c) => (
            <Pill
              key={c}
              icon={c}
              label={CATEGORY_LABELS[c].plural}
              soft
              selected={category === c}
              onPress={() => setCategory(category === c ? null : c)}
            />
          ))}
        </ScrollView>
      )}

      <ClosetFilterSheet
        visible={filtering}
        show={show}
        filters={filters}
        onChange={setFilters}
        items={items}
        outfits={outfits}
        resultCount={list.length}
        onClose={() => setFiltering(false)}
      />

      {list.length === 0 ? (
        <Empty
          text={active > 0 ? 'Nothing matches these filters.' : isMe ? 'Nothing here yet.' : 'Nothing shared yet.'}
        />
      ) : (
        <View style={styles.closetGrid}>
          {list.map((entry) => (
            <Pressable key={entry.id} style={{ width: cell }} onPress={entry.onPress} disabled={!entry.onPress}>
              <View style={[styles.closetImage, { height: cell / CLOSET_ASPECT }]}>
                <Image source={{ uri: entry.uri }} style={styles.fill} contentFit="contain" />
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

// ---------- events (brands) ----------

function HostedEvents({ hostId, width }: { hostId: string; width: number }) {
  const { data: events = [], isLoading } = useEvents(hostId);
  if (!isLoading && events.length === 0) return <Empty text="No events yet." />;
  return (
    <View style={styles.section}>
      {sortEvents(events).map((event) => (
        <EventTicket key={event.id} event={event} width={width} />
      ))}
    </View>
  );
}

// ---------- boards ----------

function Boards({ userId, isMe, width }: { userId: string; isMe: boolean; width: number }) {
  const router = useRouter();
  const { data: boards = [] } = useBoards(userId);
  const createBoard = useCreateBoard();
  const cell = (width - spacing.md) / BOARD_COLUMNS;

  const newBoard = () =>
    Alert.prompt('New lookbook', 'A name, like “Winter rotation” or “Paris trip”.', async (title) => {
      if (!title?.trim()) return;
      try {
        const id = await createBoard.mutateAsync({ title: title.slice(0, BOARD_TITLE_MAX) });
        router.push(`/board/${id}`);
      } catch (e) {
        Alert.alert('Couldn’t make the lookbook', errorMessage(e, 'Please try again.'));
      }
    });

  return (
    <View style={styles.section}>
      <View style={styles.boardGrid}>
        {isMe && (
          <Pressable style={{ width: cell }} onPress={newBoard} accessibilityRole="button">
            {/* A placeholder: a dashed outline, its title under it like a lookbook's. */}
            <View style={[styles.newBoard, { height: cell }]}>
              <Icon name="plus" size={iconSizes.row} color="gray" />
            </View>
            <Text variant="body" color="gray" style={[styles.boardTitle, styles.centered]}>
              New lookbook
            </Text>
          </Pressable>
        )}
        {boards.map((board) => (
          <BoardTile key={board.id} board={board} size={cell} onPress={() => router.push(`/board/${board.id}`)} />
        ))}
      </View>
      {!isMe && boards.length === 0 && <Empty text="No boards shared yet." />}
    </View>
  );
}

function BoardTile({ board, size, onPress }: { board: BoardSummary; size: number; onPress: () => void }) {
  const detail = [
    board.count === 1 ? '1 saved' : `${board.count} saved`,
    board.collaborating ? 'shared with you' : null,
  ]
    .filter(Boolean)
    .join('   ');
  // A lock marks a private lookbook.
  const locked = !board.collaborating && board.visibility === 'private';
  return (
    <Pressable style={{ width: size }} onPress={onPress}>
      <View style={[styles.boardCover, { height: size }]}>
        {board.covers.length === 0 ? (
          <View style={styles.boardEmpty}>
            <Icon name={board.kind === 'saved' ? 'bookmark' : 'grid'} color="gray" />
          </View>
        ) : (
          <BoardCover covers={board.covers} />
        )}
      </View>
      <Text variant="body" numberOfLines={1} style={styles.boardTitle}>
        {board.title}
      </Text>
      <View style={styles.boardMeta}>
        <Text variant="mono" color="gray" numberOfLines={1}>
          {detail}
        </Text>
        {locked && <Icon name="lock" size={iconSizes.inline} color="gray" />}
      </View>
    </Pressable>
  );
}

// A board's newest saves: one alone; two side by side; three as one tall
// beside two stacked; four two by two.
function BoardCover({ covers }: { covers: string[] }) {
  const cell = (i: number) => (
    <View key={`${covers[i]}-${i}`} style={styles.coverCell}>
      <Image source={{ uri: covers[i] }} style={styles.fill} contentFit="contain" />
    </View>
  );
  if (covers.length <= 2) return <View style={styles.coverRow}>{covers.map((_, i) => cell(i))}</View>;
  if (covers.length === 3) {
    return (
      <View style={styles.coverRow}>
        {cell(0)}
        <View style={styles.coverStack}>
          {cell(1)}
          {cell(2)}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.coverRow}>
      <View style={styles.coverStack}>
        {cell(0)}
        {cell(2)}
      </View>
      <View style={styles.coverStack}>
        {cell(1)}
        {cell(3)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  counts: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  count: {
    alignItems: 'center',
    gap: 2,
  },
  identity: {
    gap: spacing.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  city: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
    borderRadius: radii.tile,
  },
  buttonFilled: {
    backgroundColor: colors.background.black,
    borderColor: colors.background.black,
  },
  // Runs edge to edge under the tabs; long enough to read as a ground.
  tabBody: {
    minHeight: TAB_BODY_MIN,
    marginHorizontal: -spacing.md,
    marginTop: -spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
    backgroundColor: colors.background.gray50,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
    marginTop: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.text.black,
  },
  empty: {
    paddingVertical: spacing.xxl,
    textAlign: 'center',
  },
  section: {
    gap: spacing.md,
  },
  closetBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closetTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  filterBadge: {
    minWidth: FILTER_BADGE,
    height: FILTER_BADGE,
    borderRadius: FILTER_BADGE / 2,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.black,
  },
  // Room for the pills' shadow.
  filters: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  closetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.sm,
    rowGap: spacing.md,
  },
  closetImage: {
    backgroundColor: colors.background.white,
    borderRadius: radii.tile,
    overflow: 'hidden',
    padding: spacing.xs,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  boardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: spacing.lg,
  },
  boardCover: {
    backgroundColor: colors.background.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
    borderRadius: radii.tile,
    overflow: 'hidden',
  },
  newBoard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.stroke.gray300,
    borderRadius: radii.tile,
  },
  coverRow: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
  },
  coverStack: {
    flex: 1,
    gap: spacing.xs,
  },
  coverCell: {
    flex: 1,
  },
  boardEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  centered: {
    textAlign: 'center',
  },
  boardTitle: {
    paddingTop: spacing.sm,
  },
});
