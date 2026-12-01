import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon';
import { PostCaption } from '@/components/post-caption';
import { PostPoll } from '@/components/post-poll';
import { Text } from '@/components/text';
import { postLabel, type Post, type PostOutfit } from '@/data/posts';
import { colors, spacing } from '@/theme';
import type { ClothingItem } from '@/types/domain';

// Figma "POSTING": every outfit is shown at the single-outfit size (taller
// without the pieces row), each at its own proportions; when they don't all
// fit, the row scrolls sideways.
const OUTFIT_HEIGHT = 512;
const OUTFIT_WITH_ITEMS_HEIGHT = 363;
const PAIR_GAP = 42;
const ROW_GAP = 23;
// Until an image loads, assume a full-body photo's proportions.
const FALLBACK_ASPECT = 0.27;
const ITEM_HEIGHT = 72;
const ITEM_GAP = 23;
// Keeps the poll sticker clear of the action rail.
const STICKER_INSET = 96;
// The action rail's own column, so scrolling outfits never pass under it.
const RAIL_WIDTH = 48;
const FLIP_MS = 420;

type PostCardProps = {
  post: Post;
  username: string;
  isOwner: boolean;
  onVote: (optionId: string) => void;
  voting: boolean;
  onPressTag: (tag: string) => void;
};

// One post in the vertical feed (Figma "POSTING"): a serif title, the
// outfit(s) shown whole with the poll as a sticker over them, optionally the
// pieces, an action rail, then the author and caption. Back and "…" live in
// the feed's sticky header.
export function PostCard({ post, username, isOwner, onVote, voting, onPressTag }: PostCardProps) {
  const { width } = useWindowDimensions();
  const count = post.outfits.length;
  const height = post.showItems ? OUTFIT_WITH_ITEMS_HEIGHT : OUTFIT_HEIGHT;
  const gap = count === 2 ? PAIR_GAP : ROW_GAP;
  const stickerWidth = width - STICKER_INSET * 2;
  const title = count === 1 ? post.outfits[0].outfit.title || postLabel(post) : postLabel(post);

  // Every piece across the post's outfits, once each.
  const pieces: ClothingItem[] = [];
  for (const { outfit } of post.outfits) {
    for (const item of outfit.items) if (!pieces.some((p) => p.id === item.id)) pieces.push(item);
  }
  const extraTags = post.hashtags.filter((t) => !post.caption.toLowerCase().includes(`#${t}`));

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text variant="title" numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View>
        <View style={styles.stage}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.outfitScroll}
            contentContainerStyle={[styles.outfitRow, { gap }]}>
            {post.outfits.map((po) => (
              <OutfitImage key={po.outfit.id} postOutfit={po} height={height} />
            ))}
          </ScrollView>

          {post.poll && (
            <View
              style={[styles.stickerWrap, { left: (width - RAIL_WIDTH - stickerWidth) / 2, width: stickerWidth }]}
              pointerEvents="box-none">
              <PostPoll poll={post.poll} isOwner={isOwner} voting={voting} onVote={onVote} />
            </View>
          )}

          {/* Actions — not wired up yet (likes, comments, sharing come later). */}
          <View style={styles.rail}>
            <RailAction icon="heart" count="0" />
            <RailAction icon="comment" count="0" />
            <RailAction icon="share" />
            {post.allowRemix && <RailAction icon="remix" />}
            <RailAction icon="bookmark" />
          </View>
        </View>

        {post.showItems && pieces.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.itemRow}>
            {pieces.map((item) => (
              <ItemImage key={item.id} item={item} />
            ))}
          </ScrollView>
        )}
      </View>

      <View style={styles.meta}>
        <View style={styles.author}>
          <View style={styles.avatar} />
          <Text variant="label">{isOwner ? username : 'archive'}</Text>
        </View>
        {post.caption ? <PostCaption caption={post.caption} onPressTag={onPressTag} /> : null}
        {extraTags.length > 0 && (
          <Text variant="label" color="gray">
            {extraTags.map((t) => `#${t}`).join('  ')}
          </Text>
        )}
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

// Like and comments show their counts; the rest are icon-only.
function RailAction({ icon, count }: { icon: IconName; count?: string }) {
  return (
    <View style={styles.railAction}>
      <Icon name={icon} size={18} />
      {count !== undefined && <Text variant="mono">{count}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xl,
  },
  titleRow: {
    alignItems: 'center',
    minHeight: 32,
    paddingHorizontal: 56,
  },
  // Centered when the outfits fit; scrolls sideways when they don't.
  stage: {
    flexDirection: 'row',
  },
  outfitScroll: {
    flex: 1,
  },
  outfitRow: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  stickerWrap: {
    position: 'absolute',
    bottom: spacing.lg,
  },
  itemRow: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: ITEM_GAP,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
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
    top: spacing.sm,
    transform: [{ translateX: -24 }],
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray100,
    backgroundColor: colors.button.white90,
  },
  rail: {
    width: RAIL_WIDTH,
    paddingRight: spacing.md,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: spacing.xl,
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
