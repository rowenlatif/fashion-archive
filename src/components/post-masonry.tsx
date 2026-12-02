import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { CardThumb } from '@/components/milestone-card';
import { PostCaption } from '@/components/post-caption';
import { Text } from '@/components/text';
import { VerifiedBadge } from '@/components/verified-badge';
import { postTitle, type Post } from '@/data/posts';
import { colors, radii, spacing } from '@/theme';

// Posts in two staggered columns, Pinterest style (Feed, a profile's Posts).
// Each tile sits in a faint hairline frame: author and "…" on top, the look
// (or up to four of a collection's looks) with the heart in its corner, then
// the title and a gray caption.

const COLUMNS = 2;
const GAP = spacing.md;
// Thumbnail proportions (width / height): a single look is tall, a
// collection's looks shorter — which staggers the two columns.
const SINGLE_ASPECT = 0.62;
const PAIR_ASPECT = 0.85;
// Three or four looks: a grid (one tall + two stacked, or two by two).
const GRID_ASPECT = 0.75;
// A collection shows at most this many looks, then "+N".
const MAX_THUMBS = 4;
// Generated cards: the paper card's rough height for its width, plus the desk.
const CARD_ASPECT_ESTIMATE = 1.45;
// Frame padding, author row, title and caption — for balancing the columns.
const INFO_ESTIMATE = 112;
const PLACEHOLDER_ASPECTS = [0.62, 0.75, 0.85, 0.62, 0.75, 0.85];
const AVATAR = 20;

type PostMasonryProps = {
  posts: Post[];
  // Available width (the grid's own side padding is the caller's).
  width: number;
  // Gray placeholder tiles after the posts, up to this many tiles in all.
  minTiles?: number;
  onPress: (post: Post) => void;
  onMore: (post: Post) => void;
  onLike: (post: Post) => void;
};

export function PostMasonry({ posts, width, minTiles = 0, onPress, onMore, onLike }: PostMasonryProps) {
  const tileWidth = (width - GAP) / COLUMNS;
  // Real tile heights once laid out (captions and cards vary), so the columns
  // balance on what's actually there, not a guess.
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const onMeasure = (id: string, height: number) =>
    setMeasured((m) => (Math.abs((m[id] ?? 0) - height) < 1 ? m : { ...m, [id]: height }));
  const placeholders = Math.max(0, minTiles - posts.length);
  const tiles: (Post | number)[] = [...posts, ...Array.from({ length: placeholders }, (_, i) => i)];

  // Each tile goes in whichever column is shorter so far.
  const columns: (Post | number)[][] = Array.from({ length: COLUMNS }, () => []);
  const heights = Array<number>(COLUMNS).fill(0);
  for (const tile of tiles) {
    const estimate =
      tileWidth / (typeof tile === 'number' ? placeholderAspect(tile) : thumbAspect(tile)) + INFO_ESTIMATE;
    const height = typeof tile === 'number' ? estimate : (measured[tile.id] ?? estimate);
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push(tile);
    heights[shortest] += height;
  }

  return (
    <View style={styles.columns}>
      {columns.map((column, c) => (
        <View key={c} style={[styles.column, { width: tileWidth }]}>
          {column.map((tile) =>
            typeof tile === 'number' ? (
              <PlaceholderTile key={`placeholder-${tile}`} width={tileWidth} aspect={placeholderAspect(tile)} />
            ) : (
              <PostTile
                key={tile.id}
                post={tile}
                onMeasure={(height) => onMeasure(tile.id, height)}
                width={tileWidth}
                onPress={() => onPress(tile)}
                onMore={() => onMore(tile)}
                onLike={() => onLike(tile)}
              />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

function placeholderAspect(index: number): number {
  return PLACEHOLDER_ASPECTS[index % PLACEHOLDER_ASPECTS.length];
}

function thumbAspect(post: Post): number {
  if (post.card) return 1 / CARD_ASPECT_ESTIMATE;
  const count = post.outfits.length;
  return count <= 1 ? SINGLE_ASPECT : count === 2 ? PAIR_ASPECT : GRID_ASPECT;
}

type PostTileProps = {
  post: Post;
  width: number;
  onPress: () => void;
  onMore: () => void;
  onLike: () => void;
  onMeasure: (height: number) => void;
};

function PostTile({ post, width, onPress, onMore, onLike, onMeasure }: PostTileProps) {
  const router = useRouter();
  const inner = width - spacing.sm * 2;
  const cardName = (post.author?.firstName?.split(/\s+/)[0] || post.author?.handle || '').toLowerCase();
  return (
    <Pressable
      style={[styles.tile, { width }]}
      onPress={onPress}
      onLayout={(e) => onMeasure(e.nativeEvent.layout.height)}>
      <View style={styles.tileHeader}>
        <Pressable style={styles.author} onPress={() => router.push(`/user/${post.userId}`)} accessibilityRole="link">
          <Avatar profile={post.author} size={AVATAR} />
          <Text variant="mono" numberOfLines={1} style={styles.authorName}>
            {post.author?.handle ?? 'archive'}
          </Text>
          <VerifiedBadge profile={post.author} size={12} />
        </Pressable>
        {/* When it was posted, and pinning, are in this menu. */}
        <Pressable onPress={onMore} hitSlop={spacing.sm} accessibilityLabel="More">
          <Icon name="more" />
        </Pressable>
      </View>

      <View style={styles.thumb}>
        {post.card ? (
          <View style={styles.desk}>
            <View style={styles.deskCard}>
              <CardThumb card={post.card} name={cardName} width={inner - spacing.lg * 2} />
            </View>
          </View>
        ) : (
          <Looks post={post} height={inner / thumbAspect(post)} />
        )}
      </View>

      <View style={styles.info}>
        <Text variant="body" numberOfLines={1}>
          {postTitle(post)}
        </Text>
        {post.caption ? <PostCaption caption={post.caption} numberOfLines={2} color="gray" variant="mono" /> : null}
      </View>
    </Pressable>
  );
}

// A post's looks: one alone; two side by side; three as one tall beside two
// stacked; four two by two. More than four: "+N" on the last.
function Looks({ post, height }: { post: Post; height: number }) {
  const looks = post.outfits.slice(0, MAX_THUMBS).map((po) => po.outfit);
  const extra = post.outfits.length - looks.length;
  const cell = (index: number) => (
    <View key={looks[index].id} style={styles.cell}>
      <Image source={{ uri: looks[index].photoUrl }} style={styles.fill} contentFit="contain" />
      {extra > 0 && index === looks.length - 1 && (
        <Text variant="mono" style={styles.extra}>
          +{extra}
        </Text>
      )}
    </View>
  );

  if (looks.length <= 2) {
    return <View style={[styles.looks, { height }]}>{looks.map((_, i) => cell(i))}</View>;
  }
  if (looks.length === 3) {
    return (
      <View style={[styles.looks, { height }]}>
        {cell(0)}
        <View style={styles.stack}>
          {cell(1)}
          {cell(2)}
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.looks, { height }]}>
      <View style={styles.stack}>
        {cell(0)}
        {cell(2)}
      </View>
      <View style={styles.stack}>
        {cell(1)}
        {cell(3)}
      </View>
    </View>
  );
}

function PlaceholderTile({ width, aspect }: { width: number; aspect: number }) {
  const inner = width - spacing.sm * 2;
  return (
    <View style={[styles.tile, { width }]}>
      <View style={[styles.placeholder, { height: inner / aspect }]} />
      <View style={styles.info}>
        <View style={[styles.placeholderLine, { width: inner * 0.6 }]} />
        <View style={[styles.placeholderLine, styles.placeholderLineShort, { width: inner * 0.4 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: GAP,
  },
  column: {
    gap: spacing.md,
  },
  // A faint hairline frame around each post.
  tile: {
    backgroundColor: colors.background.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
    borderRadius: radii.tile,
    padding: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  // Avatar, username and "…" above the picture.
  tileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  author: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  authorName: {
    flexShrink: 1,
  },
  thumb: {
    backgroundColor: colors.background.gray50,
  },
  looks: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    paddingBottom: spacing.sm,
  },
  stack: {
    flex: 1,
    gap: spacing.xs,
  },
  cell: {
    flex: 1,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  extra: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  // Inside the picture frame, bottom right.
  likes: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  // A generated card sits on the desk, a little askew.
  desk: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    overflow: 'hidden',
  },
  deskCard: {
    transform: [{ rotate: '-0.8deg' }],
  },
  info: {
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  placeholder: {
    backgroundColor: colors.background.placeholder,
  },
  placeholderLine: {
    height: 12,
    borderRadius: 2,
    backgroundColor: colors.background.placeholder,
  },
  placeholderLineShort: {
    marginTop: spacing.xs,
  },
});
