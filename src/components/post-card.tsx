import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon';
import { PostCaption } from '@/components/post-caption';
import { PostPoll } from '@/components/post-poll';
import { Text } from '@/components/text';
import { postLabel, type Post, type PostOutfit } from '@/data/posts';
import { colors, spacing } from '@/theme';
import type { ClothingItem } from '@/types/domain';

// Figma "POSTING": outfit heights and the gaps between them, by outfit count.
const SINGLE_HEIGHT = 512;
const SINGLE_WITH_ITEMS_HEIGHT = 363;
const HEIGHT_BY_COUNT: Record<number, number> = { 2: 363, 3: 306, 4: 241 };
const MANY_HEIGHT = 241;
const GAP_BY_COUNT: Record<number, number> = { 2: 42 };
const DEFAULT_GAP = 23;
// Until an image loads, assume a full-body photo's proportions.
const FALLBACK_ASPECT = 0.27;
const ITEM_HEIGHT = 72;
const ITEM_GAP = 23;
const RAIL_RIGHT = spacing.md;
const FLIP_MS = 420;

type PostCardProps = {
  post: Post;
  username: string;
  isOwner: boolean;
  onBack: () => void;
  onMore: () => void;
  onVote: (optionId: string) => void;
  voting: boolean;
  onPressTag: (tag: string) => void;
};

// One post as it appears in the vertical feed (Figma "POSTING"): a serif
// title with back and more, the outfit(s) shown whole, optionally the pieces,
// an action rail on the right, then the author, caption and poll.
export function PostCard({ post, username, isOwner, onBack, onMore, onVote, voting, onPressTag }: PostCardProps) {
  const count = post.outfits.length;
  const height =
    count === 1 ? (post.showItems ? SINGLE_WITH_ITEMS_HEIGHT : SINGLE_HEIGHT) : (HEIGHT_BY_COUNT[count] ?? MANY_HEIGHT);
  const gap = GAP_BY_COUNT[count] ?? DEFAULT_GAP;
  const title = count === 1 ? post.outfits[0].outfit.title || postLabel(post) : postLabel(post);

  // Every piece across the post's outfits, once each.
  const pieces: ClothingItem[] = [];
  for (const { outfit } of post.outfits) {
    for (const item of outfit.items) if (!pieces.some((p) => p.id === item.id)) pieces.push(item);
  }

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Pressable onPress={onBack} hitSlop={spacing.sm} style={styles.titleSide} accessibilityLabel="Back">
          <Icon name="chevron" rotation={90} />
        </Pressable>
        <View style={styles.titleCenter} pointerEvents="none">
          <Text variant="title" numberOfLines={1}>
            {title}
          </Text>
        </View>
        <Pressable onPress={onMore} hitSlop={spacing.sm} style={[styles.titleSide, styles.titleRight]} accessibilityLabel="More">
          <Icon name="more" />
        </Pressable>
      </View>

      <View style={styles.media}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.outfitRow, { gap }]}>
          {post.outfits.map((po) => (
            <OutfitImage key={po.outfit.id} postOutfit={po} height={height} />
          ))}
        </ScrollView>

        {post.showItems && pieces.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.itemRow}>
            {pieces.map((item) => (
              <ItemImage key={item.id} item={item} />
            ))}
          </ScrollView>
        )}

        {/* Actions — not wired up yet (likes, comments, sharing come later). */}
        <View style={styles.rail} pointerEvents="box-none">
          <RailAction icon="heart" label="0" />
          <RailAction icon="comment" label="0" />
          <RailAction icon="share" label="Share" />
          <RailAction icon="remix" label="Remix" />
          <RailAction icon="bookmark" label="Save" />
        </View>
      </View>

      <View style={styles.meta}>
        <View style={styles.author}>
          <View style={styles.avatar} />
          <Text variant="label">{isOwner ? username : 'archive'}</Text>
        </View>
        {post.caption ? <PostCaption caption={post.caption} onPressTag={onPressTag} /> : null}
        {post.hashtags.length > 0 && (
          <Text variant="mono" color="gray">
            {post.hashtags
              .filter((t) => !post.caption.toLowerCase().includes(`#${t}`))
              .map((t) => `#${t}`)
              .join('  ')}
          </Text>
        )}
        {post.poll && <PostPoll poll={post.poll} isOwner={isOwner} voting={voting} onVote={onVote} />}
      </View>
    </View>
  );
}

// An outfit photo sized to its own proportions at the given height, with a
// flip to the back when there is one.
function OutfitImage({ postOutfit, height }: { postOutfit: PostOutfit; height: number }) {
  const { outfit, backPhotoUrl } = postOutfit;
  const [aspect, setAspect] = useState(FALLBACK_ASPECT);
  const [showingBack, setShowingBack] = useState(false);
  const flip = useSharedValue(0);

  const toggle = () => {
    const next = !showingBack;
    setShowingBack(next);
    flip.set(withTiming(next ? 1 : 0, { duration: FLIP_MS, easing: Easing.inOut(Easing.cubic) }));
  };

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(flip.get(), [0, 1], [0, 180])}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(flip.get(), [0, 1], [180, 360])}deg` }],
  }));

  return (
    <View style={{ width: height * aspect, height }}>
      <Animated.View style={[styles.face, frontStyle]}>
        <Image
          source={{ uri: outfit.photoUrl }}
          style={styles.fill}
          contentFit="contain"
          onLoad={(e) => setAspect(e.source.width / e.source.height)}
        />
      </Animated.View>
      {backPhotoUrl && (
        <>
          <Animated.View style={[styles.face, backStyle]}>
            <Image source={{ uri: backPhotoUrl }} style={styles.fill} contentFit="contain" />
          </Animated.View>
          <Pressable style={styles.flip} onPress={toggle} hitSlop={spacing.sm} accessibilityLabel="Flip photo">
            <Text variant="mono">{showingBack ? 'Front' : 'Back'}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

// A piece thumbnail at the row height, at its own proportions.
function ItemImage({ item }: { item: ClothingItem }) {
  const [aspect, setAspect] = useState(0.75);
  return (
    <View style={{ width: ITEM_HEIGHT * aspect, height: ITEM_HEIGHT }}>
      <Image
        source={{ uri: item.cutoutImageUrl ?? item.imageUrl }}
        style={styles.fill}
        contentFit="contain"
        onLoad={(e) => setAspect(Math.min(e.source.width / e.source.height, 1.2))}
      />
    </View>
  );
}

function RailAction({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.railAction}>
      <Icon name={icon} size={18} />
      <Text variant="mono">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
    paddingHorizontal: spacing.md,
  },
  titleSide: {
    width: 38,
    height: 24,
    justifyContent: 'center',
    zIndex: 1,
  },
  titleRight: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
  },
  titleCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 56,
  },
  media: {
    gap: spacing.sm,
  },
  // Centered when the outfits fit; scrolls sideways when they don't.
  outfitRow: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  itemRow: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: ITEM_GAP,
    paddingHorizontal: spacing.md,
  },
  face: {
    ...StyleSheet.absoluteFill,
    backfaceVisibility: 'hidden',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  flip: {
    position: 'absolute',
    left: '50%',
    bottom: spacing.sm,
    transform: [{ translateX: -24 }],
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray100,
    backgroundColor: colors.button.white90,
  },
  rail: {
    position: 'absolute',
    right: RAIL_RIGHT,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  railAction: {
    alignItems: 'center',
    gap: 2,
  },
  meta: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  avatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.background.placeholder,
  },
});
