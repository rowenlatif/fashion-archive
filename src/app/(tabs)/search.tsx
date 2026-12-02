import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTabBarInset } from '@/components/glass-tab-bar';
import { Icon } from '@/components/icon';
import { Pill, PILL_ROW_PADDING } from '@/components/pill';
import { PlaceholderGrid } from '@/components/placeholder-grid';
import { SearchBar } from '@/components/search-bar';
import { Text } from '@/components/text';
import { useItems } from '@/data/items';
import { formatOutfitDate, useOutfits } from '@/data/outfits';
import { usePosts } from '@/data/posts';
import { addRecentSearch, clearRecentSearches, loadRecentSearches } from '@/data/recent-searches';
import { SAMPLE_EVENTS, SAMPLE_POSTS, SAMPLE_PROFILES, type SocialPost } from '@/data/sample-social';
import { searchArchive, type Match, type MatchKind } from '@/data/search';
import { colors, spacing } from '@/theme';
import { CATEGORY_LABELS } from '@/types/domain';

type Filter = 'all' | MatchKind;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'outfit', label: 'Outfits' },
  { value: 'piece', label: 'Pieces' },
  { value: 'brand', label: 'Brands' },
  { value: 'post', label: 'Posts' },
  { value: 'profile', label: 'Profiles' },
  { value: 'event', label: 'Events' },
];
const SECTION_TITLES: Record<MatchKind, string> = {
  outfit: 'Outfits',
  piece: 'Pieces',
  brand: 'Brands',
  post: 'Posts',
  profile: 'Profiles',
  event: 'Events',
};
const KIND_ORDER: MatchKind[] = ['outfit', 'piece', 'brand', 'post', 'profile', 'event'];
// Best matches shown under the top result before "Show all … results".
const BEST_MATCHES = 6;

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Search, Spotify-style: a browse view until the bar is tapped; then recent
// searches; then live results as you type. "All" shows a top result and the
// best matches across everything, with "Show all … results" to see the rest;
// the pills narrow to one kind. Profiles, posts and events come from sample
// data until those features exist.
export default function SearchScreen() {
  const router = useRouter();
  const tabBarInset = useTabBarInset();
  const inputRef = useRef<TextInput>(null);
  const { data: outfits = [] } = useOutfits();
  const { data: pieces = [] } = useItems();
  const { data: myPosts = [] } = usePosts();
  // Your real posts, shaped like search's post entries, ahead of the samples.
  const realPosts: SocialPost[] = myPosts.map((post) => ({
    id: post.id,
    authorId: post.userId,
    caption: post.caption || (post.outfits.length > 1 ? 'Collection' : 'OOTD'),
    tags: post.hashtags,
    date: post.createdAt.slice(0, 10),
  }));
  const realPostIds = new Set(realPosts.map((p) => p.id));

  // ?q= opens Search with a query already filled in (links, shortcuts).
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(q ?? '');
  const [focused, setFocused] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [showAll, setShowAll] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    loadRecentSearches().then(setRecent);
  }, []);

  const remember = (term: string) => {
    addRecentSearch(term, recent).then(setRecent);
  };

  const changeQuery = (text: string) => {
    setQuery(text);
    setShowAll(false);
  };

  const cancel = () => {
    changeQuery('');
    setFilter('all');
    setFocused(false);
    Keyboard.dismiss();
  };

  const runSearch = (term: string, nextFilter: Filter = 'all') => {
    changeQuery(term);
    setFilter(nextFilter);
    setFocused(true);
    remember(term);
  };

  // Where each kind of result leads. Posts, profiles and events have no
  // screens yet, so they're shown without a destination.
  const onPressMatch = (match: Match): (() => void) | undefined => {
    switch (match.kind) {
      case 'outfit':
        return () => {
          remember(query);
          router.push(`/outfit/${match.outfit.id}`);
        };
      case 'piece':
        // A piece shows the outfits it's in.
        return () => runSearch(match.piece.title, 'outfit');
      case 'brand':
        // A brand shows its pieces.
        return () => runSearch(match.brand.name, 'piece');
      case 'post':
        // Your own posts open; sample posts have nowhere to go yet.
        return realPostIds.has(match.post.id)
          ? () => {
              remember(query);
              router.push(`/post/${match.post.id}`);
            }
          : undefined;
      default:
        return undefined;
    }
  };

  const results = searchArchive(query, {
    outfits,
    pieces,
    posts: [...realPosts, ...SAMPLE_POSTS],
    profiles: SAMPLE_PROFILES,
    events: SAMPLE_EVENTS,
  });
  const hasQuery = query.trim().length > 0;
  const [top, ...rest] = results.ranked;
  const best = rest.slice(0, BEST_MATCHES);
  const hasMore = rest.length > BEST_MATCHES;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <SearchBar
          inputRef={inputRef}
          value={query}
          onChangeText={changeQuery}
          placeholder="Search outfits, pieces, people, events"
          onFocus={() => setFocused(true)}
          onSubmitEditing={() => remember(query)}
          style={styles.bar}
        />
        {(focused || hasQuery) && (
          <Pressable onPress={cancel} hitSlop={spacing.sm}>
            <Text variant="label">Cancel</Text>
          </Pressable>
        )}
      </View>

      {hasQuery && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersScroll}
          contentContainerStyle={styles.filters}>
          {FILTERS.map((f) => (
            <Pill
              key={f.value}
              label={f.label}
              selected={filter === f.value}
              onPress={() => {
                setFilter(f.value);
                setShowAll(false);
              }}
            />
          ))}
        </ScrollView>
      )}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: tabBarInset + spacing.lg }}>
        {!hasQuery && !focused && <PlaceholderGrid banner />}

        {!hasQuery && focused && (
          <View style={styles.section}>
            {recent.length > 0 ? (
              <>
                <View style={styles.sectionHeader}>
                  <Text variant="bodyLarge">Recent searches</Text>
                  <Pressable
                    onPress={() => {
                      clearRecentSearches();
                      setRecent([]);
                    }}
                    hitSlop={spacing.sm}>
                    <Text variant="caption">Clear</Text>
                  </Pressable>
                </View>
                {recent.map((term) => (
                  <Pressable key={term} style={styles.recentRow} onPress={() => runSearch(term)}>
                    <Icon name="time" color="gray" />
                    <Text variant="label">{term}</Text>
                  </Pressable>
                ))}
              </>
            ) : (
              <Text variant="label" color="gray" style={styles.hint}>
                Search outfits, pieces, brands, people, events and #tags.
              </Text>
            )}
          </View>
        )}

        {hasQuery && results.ranked.length === 0 && (
          <View style={styles.empty}>
            <Text variant="bodyLarge">No results for “{query.trim()}”</Text>
            <Text variant="label" color="gray">
              Try a piece, brand, person, event or #tag.
            </Text>
          </View>
        )}

        {hasQuery && results.ranked.length > 0 && filter === 'all' && (
          <View style={styles.results}>
            <View style={styles.section}>
              <Text variant="bodyLarge">Top result</Text>
              <TopResult match={top} onPress={onPressMatch(top)} />
            </View>

            {!showAll && best.length > 0 && (
              <View style={styles.section}>
                <Text variant="bodyLarge">Best matches</Text>
                {best.map((match) => (
                  <MatchRow key={match.key} match={match} onPress={onPressMatch(match)} />
                ))}
              </View>
            )}

            {!showAll && hasMore && (
              <Pressable style={styles.showAll} onPress={() => setShowAll(true)}>
                <Text variant="label">
                  Show all “<Text variant="labelBold">{query.trim()}</Text>” results
                </Text>
              </Pressable>
            )}

            {showAll &&
              KIND_ORDER.filter((kind) => results.byKind[kind].length > 0).map((kind) => (
                <Section key={kind} title={SECTION_TITLES[kind]}>
                  {results.byKind[kind].map((match) => (
                    <MatchRow key={match.key} match={match} onPress={onPressMatch(match)} />
                  ))}
                </Section>
              ))}
          </View>
        )}

        {hasQuery && filter !== 'all' && (
          <View style={styles.results}>
            {results.byKind[filter].length > 0 ? (
              <Section title={SECTION_TITLES[filter]}>
                {results.byKind[filter].map((match) => (
                  <MatchRow key={match.key} match={match} onPress={onPressMatch(match)} />
                ))}
              </Section>
            ) : (
              results.ranked.length > 0 && (
                <Text variant="label" color="gray" style={styles.noneOfKind}>
                  No {SECTION_TITLES[filter].toLowerCase()} match “{query.trim()}”.
                </Text>
              )
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Display details shared by rows and the top-result card.
function describe(match: Match): { title: string; kindLabel: string; detail: string } {
  switch (match.kind) {
    case 'outfit':
      return {
        title: match.outfit.title || 'Untitled outfit',
        kindLabel: 'Outfit',
        detail: [formatOutfitDate(match.outfit.wornDate), match.outfit.tags[0]].filter(Boolean).join('   '),
      };
    case 'piece':
      return {
        title: match.piece.title,
        kindLabel: 'Piece',
        detail: [match.piece.brand, CATEGORY_LABELS[match.piece.category].plural].filter(Boolean).join('   '),
      };
    case 'brand':
      return {
        title: match.brand.name,
        kindLabel: 'Brand',
        detail: `${match.brand.pieceCount} ${match.brand.pieceCount === 1 ? 'piece' : 'pieces'}`,
      };
    case 'post':
      return {
        title: match.post.caption,
        kindLabel: 'Post',
        detail: [match.author && `@${match.author.handle}`, match.post.tags.map((t) => `#${t}`).join(' ')]
          .filter(Boolean)
          .join('   '),
      };
    case 'profile':
      return { title: match.profile.name, kindLabel: 'Profile', detail: `@${match.profile.handle}` };
    case 'event':
      return {
        title: match.event.title,
        kindLabel: 'Event',
        detail: [formatOutfitDate(match.event.date), match.event.location].join('   '),
      };
  }
}

// The square/round visual at the start of a row.
function Thumb({ match, large }: { match: Match; large?: boolean }) {
  const size = large ? styles.thumbLarge : styles.thumb;
  switch (match.kind) {
    case 'outfit':
    case 'piece': {
      const uri = match.kind === 'outfit' ? match.outfit.photoUrl : (match.piece.cutoutImageUrl ?? match.piece.imageUrl);
      return (
        <View style={size}>
          <Image source={{ uri }} style={styles.fill} contentFit="contain" />
        </View>
      );
    }
    case 'brand':
      return (
        <View style={[size, styles.round, styles.roundFill]}>
          {match.brand.image && <Image source={{ uri: match.brand.image }} style={styles.fill} contentFit="contain" />}
        </View>
      );
    case 'profile':
      // Round avatar placeholder with their initial, like an artist in Spotify.
      return (
        <View style={[size, styles.round, styles.placeholder, styles.center]}>
          <Text variant="title" color="white">
            {match.profile.name[0]}
          </Text>
        </View>
      );
    case 'post':
      return <View style={[size, styles.placeholder]} />;
    case 'event': {
      const [, month, day] = match.event.date.split('-').map(Number);
      return (
        <View style={[size, styles.dateBlock, styles.center]}>
          <Text variant="micro">{MONTHS[month - 1]}</Text>
          <Text variant="title">{day}</Text>
        </View>
      );
    }
  }
}

function MatchRow({ match, onPress }: { match: Match; onPress?: () => void }) {
  const { title, kindLabel, detail } = describe(match);
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
      <Thumb match={match} />
      <View style={styles.rowText}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="mono" color="gray" numberOfLines={1}>
          {[kindLabel, detail].filter(Boolean).join('   ')}
        </Text>
      </View>
      {onPress && <Icon name="chevron" size={8} rotation={270} color="gray" />}
    </Pressable>
  );
}

// The single best match, shown large in its own card.
function TopResult({ match, onPress }: { match: Match; onPress?: () => void }) {
  const { title, kindLabel, detail } = describe(match);
  return (
    <Pressable style={styles.topCard} onPress={onPress} disabled={!onPress}>
      <Thumb match={match} large />
      <View style={styles.topText}>
        <Text variant="title" numberOfLines={2}>
          {title}
        </Text>
        <View style={styles.topMeta}>
          <View style={styles.kindPill}>
            <Text variant="micro" color="white">
              {kindLabel.toUpperCase()}
            </Text>
          </View>
          <Text variant="mono" color="gray" numberOfLines={1} style={styles.topDetail}>
            {detail}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="bodyLarge">{title}</Text>
      {children}
    </View>
  );
}

const THUMB_WIDTH = 48;
const THUMB_HEIGHT = 64;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  bar: {
    flex: 1,
    marginHorizontal: 0,
  },
  filtersScroll: {
    flexGrow: 0,
  },
  // Vertical room keeps the pills' shadow from being clipped.
  filters: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: PILL_ROW_PADDING,
  },
  results: {
    gap: spacing.xl,
    paddingTop: spacing.xs,
  },
  section: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  hint: {
    paddingTop: spacing.xl,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  noneOfKind: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
  },
  showAll: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  topCard: {
    flexDirection: 'row',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: spacing.md,
    backgroundColor: colors.background.gray50,
  },
  topText: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  topDetail: {
    flex: 1,
  },
  kindPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: spacing.md,
    backgroundColor: colors.button.black,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  thumb: {
    width: THUMB_WIDTH,
    height: THUMB_HEIGHT,
    overflow: 'hidden',
  },
  thumbLarge: {
    width: 72,
    height: 96,
    overflow: 'hidden',
  },
  round: {
    height: undefined,
    aspectRatio: 1,
    alignSelf: 'center',
    borderRadius: 999,
  },
  roundFill: {
    backgroundColor: colors.background.gray50,
    padding: spacing.xs,
  },
  placeholder: {
    backgroundColor: colors.background.placeholder,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Event date tile: month over day, like a tear-off calendar.
  dateBlock: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
});
