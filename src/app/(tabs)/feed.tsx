import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { AllEventsStub, EventTicket } from '@/components/event-ticket';
import { Fab } from '@/components/fab';
import { useTabBarInset } from '@/components/glass-tab-bar';
import { Icon } from '@/components/icon';
import { CardThumb } from '@/components/milestone-card';
import { PostMasonry } from '@/components/post-masonry';
import { PostMenu } from '@/components/post-menu';
import { Text } from '@/components/text';
import { eventStatus, sortEvents, useEvents } from '@/data/events';
import { useCardSuggestions, useDismissCard, type CardSuggestion } from '@/data/milestones';
import { usePosts, useToggleLike, type Post } from '@/data/posts';
import { useSession } from '@/hooks/use-session';
import { useFirstName } from '@/lib/display-name';
import { colors, spacing } from '@/theme';

const LOGO_A = require('@/assets/images/brand/logo-a.svg');
// Placeholder tiles after the real posts, until there's more content.
const MIN_TILES = 6;
const PROMPT_THUMB = 48;
const BELL = 20;

// Feed: posts in two staggered columns, Pinterest style. Each tile shows the
// look (or a collection's looks, up to four), a "…" menu, then the title,
// caption, author and hearts. + (bottom right, like Library) creates a post.
// Above the grid, the app offers a generated card when one is ready ("Your
// November recap is ready. Post it?").
export default function FeedScreen() {
  const router = useRouter();
  const tabBarInset = useTabBarInset();
  const { width } = useWindowDimensions();
  const { data: posts = [] } = usePosts();
  const { session } = useSession();
  const cardName = useFirstName();
  const { suggestions } = useCardSuggestions();
  const dismissCard = useDismissCard();
  const like = useToggleLike();
  const [menuFor, setMenuFor] = useState<Post | null>(null);
  const suggestion = suggestions[0];
  // Happening now and upcoming first, then recent.
  const { data: allEvents = [] } = useEvents();
  // Past ones stay off the feed; the Events tab has them.
  const events = sortEvents(allEvents).filter((e) => eventStatus(e) !== 'recent');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.logo} accessibilityRole="header" accessibilityLabel="Archive">
          <Image source={LOGO_A} style={styles.logoGlyph} contentFit="contain" />
          <Text variant="title">RCHIVE</Text>
        </View>
        <Pressable
          style={styles.notifications}
          hitSlop={spacing.sm}
          onPress={() => router.push('/notifications')}
          accessibilityLabel="Notifications">
          <Icon name="bell" size={BELL} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: tabBarInset + spacing.xxxl }]}>
        {suggestion && (
          <SuggestionPrompt
            suggestion={suggestion}
            more={suggestions.length - 1}
            username={cardName}
            onOpen={() => router.push({ pathname: '/milestone/[key]', params: { key: suggestion.key } })}
            onSeeAll={() => router.push('/milestones')}
            onDismiss={() => dismissCard.mutate(suggestion.key)}
          />
        )}
        {/* Events, as a row of tickets; the last stub opens them all. */}
        {events.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.eventsScroll}
            contentContainerStyle={styles.eventsRow}>
            {events.map((event) => (
              <EventTicket key={event.id} event={event} compact />
            ))}
            <AllEventsStub onPress={() => router.push('/events')} />
          </ScrollView>
        )}
        {__DEV__ && (
          <Pressable
            style={styles.devLink}
            onPress={() => router.push({ pathname: '/milestones', params: { dev: '1' } })}>
            <Text variant="caption">Every card type (dev only)</Text>
          </Pressable>
        )}
        <PostMasonry
          posts={posts}
          width={width - spacing.md * 2}
          minTiles={MIN_TILES}
          onPress={(post) => router.push(`/post/${post.id}`)}
          onMore={setMenuFor}
          onLike={(post) => like.mutate({ postId: post.id, liked: !post.likedByMe })}
        />
      </ScrollView>

      <BottomBlur />
      <PostMenu post={menuFor} isOwner={menuFor?.userId === session?.user.id} onClose={() => setMenuFor(null)} />
      <View style={[styles.fabWrap, { bottom: tabBarInset + spacing.lg }]}>
        <Fab onPress={() => router.push('/create-post')} accessibilityLabel="Create post" />
      </View>
    </SafeAreaView>
  );
}

// The ask for a ready card: a tiny preview, the prompt, and "Not now".
function SuggestionPrompt({
  suggestion,
  more,
  username,
  onOpen,
  onSeeAll,
  onDismiss,
}: {
  suggestion: CardSuggestion;
  more: number;
  username: string;
  onOpen: () => void;
  onSeeAll: () => void;
  onDismiss: () => void;
}) {
  return (
    <View style={styles.prompt}>
      <Pressable style={styles.promptMain} onPress={onOpen} accessibilityRole="button">
        <View style={styles.promptThumb}>
          <CardThumb card={suggestion.card} name={username} width={PROMPT_THUMB - spacing.sm} />
        </View>
        <View style={styles.promptText}>
          <Text variant="label">{suggestion.prompt}</Text>
          {more > 0 && (
            <Text variant="caption" onPress={onSeeAll}>
              {more === 1 ? '1 more card ready' : `${more} more cards ready`}
            </Text>
          )}
        </View>
      </Pressable>
      <Pressable onPress={onDismiss} hitSlop={spacing.md} accessibilityLabel="Not now">
        <Icon name="close" color="gray" />
      </Pressable>
    </View>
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
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Figma: the "a" glyph tucks 3pt into the wordmark.
  logoGlyph: {
    width: 21,
    height: 19.04,
    marginRight: -3,
  },
  notifications: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  grid: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  prompt: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
  promptMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  promptThumb: {
    width: PROMPT_THUMB,
    height: PROMPT_THUMB * 1.25,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.background.gray50,
  },
  promptText: {
    flex: 1,
    gap: 2,
  },
  // Full-bleed: the row scrolls under the screen edges.
  eventsScroll: {
    marginHorizontal: -spacing.md,
    flexGrow: 0,
  },
  // Vertical room so the notches and the tickets' soft shadow aren't clipped.
  eventsRow: {
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  devLink: {
    width: '100%',
  },
  fabWrap: {
    position: 'absolute',
    right: spacing.xxl,
  },
});
