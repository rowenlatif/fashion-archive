import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { Icon, type IconName } from '@/components/icon';
import { MilestoneCard } from '@/components/milestone-card';
import { OutfitDetailsCard } from '@/components/outfit-details-card';
import { PostCaption, PostTags } from '@/components/post-caption';
import { PostPoll } from '@/components/post-poll';
import { Text } from '@/components/text';
import { useAddToBoard } from '@/data/boards';
import { postTitle, type Post } from '@/data/posts';
import { errorMessage } from '@/lib/error-message';
import { panelEntering, panelExiting } from '@/lib/panel-animations';
import { shareLink } from '@/lib/share-link';
import { colors, gradients, spacing } from '@/theme';
import type { ClothingItem } from '@/types/domain';

// Figma "POSTING": every model photo is shown whole at the same height, each
// at its own proportions; when they don't all fit, the row scrolls sideways.
const OUTFIT_HEIGHT = 512;
const PAIR_GAP = 42;
const ROW_GAP = 23;
// A back photo sits right beside its front.
const BACK_GAP = spacing.sm;
// Until an image loads, assume a full-body photo's proportions.
const FALLBACK_ASPECT = 0.27;
// The action rail floats over the photos' right edge.
const RAIL_WIDTH = 48;
const FADE_WIDTH = RAIL_WIDTH + spacing.lg;
// Models other than the one whose pieces are open.
const DIMMED_OPACITY = 0.35;
const AVATAR = 20;

type PostCardProps = {
  post: Post;
  username: string;
  // The first name printed on generated cards.
  cardName: string;
  isOwner: boolean;
  onVote: (optionId: string) => void;
  voting: boolean;
  onPressTag: (tag: string) => void;
  onLike: () => void;
};

// A photo in the row: an outfit's front, or its back.
type Shot = { key: string; uri: string; outfitIndex: number; isBack: boolean };

// One post in the vertical feed (Figma "POSTING"): a serif title, the
// model photo(s) shown whole, an action rail floating over them, then the
// author, caption, tags and poll. With "show items" on, tapping a model pops
// up its pieces; they follow along as you scroll to the other models.
export function PostCard(props: PostCardProps) {
  return props.post.card ? <CardPost {...props} /> : <OutfitPost {...props} />;
}

function OutfitPost({ post, username, isOwner, onVote, voting, onPressTag, onLike }: PostCardProps) {
  const outfitCount = post.outfits.length;
  const outfitGap = outfitCount === 2 ? PAIR_GAP : ROW_GAP;

  const shots: Shot[] = post.outfits.flatMap((po, i) => {
    const front = { key: `${po.outfit.id}-front`, uri: po.outfit.photoUrl, outfitIndex: i, isBack: false };
    return po.backPhotoUrl
      ? [front, { key: `${po.outfit.id}-back`, uri: po.backPhotoUrl, outfitIndex: i, isBack: true }]
      : [front];
  });

  // Which outfit's pieces are open (null: closed).
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const openItems = openIndex !== null ? (post.outfits[openIndex]?.outfit.items ?? []) : [];

  // Whether the row overflows (then it scrolls and leaves room for the rail).
  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const overflows = viewportWidth > 0 && contentWidth > viewportWidth + 1;
  const shotFrames = useRef<Record<string, { x: number; width: number }>>({});

  const onPressShot = (outfitIndex: number) => {
    if (!post.showItems) return;
    setOpenIndex((current) => (current === outfitIndex ? null : outfitIndex));
  };

  // While pieces are open, they follow the model nearest the middle.
  const onScrollRow = (offsetX: number) => {
    if (openIndex === null) return;
    const center = offsetX + viewportWidth / 2;
    let nearest = openIndex;
    let best = Infinity;
    for (const shot of shots) {
      const frame = shotFrames.current[shot.key];
      if (!frame) continue;
      const distance = Math.abs(frame.x + frame.width / 2 - center);
      if (distance < best) {
        best = distance;
        nearest = shot.outfitIndex;
      }
    }
    if (nearest !== openIndex) setOpenIndex(nearest);
  };

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text variant="title" numberOfLines={1}>
          {postTitle(post)}
        </Text>
      </View>

      <View style={styles.stage}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          onLayout={(e) => setViewportWidth(e.nativeEvent.layout.width)}
          onContentSizeChange={(w) => setContentWidth(w)}
          onScroll={(e) => onScrollRow(e.nativeEvent.contentOffset.x)}
          scrollEventThrottle={64}
          contentContainerStyle={styles.outfitRow}>
          {shots.map((shot, i) => {
            const prev = shots[i - 1];
            const marginLeft = !prev ? 0 : prev.outfitIndex === shot.outfitIndex ? BACK_GAP : outfitGap;
            const dimmed = openIndex !== null && openIndex !== shot.outfitIndex;
            return (
              <Pressable
                key={shot.key}
                onPress={() => onPressShot(shot.outfitIndex)}
                disabled={!post.showItems}
                accessibilityLabel={post.showItems ? 'Show pieces' : undefined}
                onLayout={(e) => {
                  shotFrames.current[shot.key] = { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width };
                }}
                style={{ marginLeft, opacity: dimmed ? DIMMED_OPACITY : 1 }}>
                <OutfitImage uri={shot.uri} height={OUTFIT_HEIGHT} />
              </Pressable>
            );
          })}
          {/* Lets the last model scroll clear of the rail. */}
          {overflows && <View style={styles.railSpacer} />}
        </ScrollView>

        <LinearGradient
          colors={gradients.railFade.colors}
          start={gradients.railFade.start}
          end={gradients.railFade.end}
          style={styles.railFade}
          pointerEvents="none"
        />
        {/* Hearts work; comments and sharing come later. */}
        <View style={styles.rail} pointerEvents="box-none">
          <RailAction icon="heart" count={String(post.likes)} active={post.likedByMe} onPress={onLike} />
          <RailAction icon="comment" count="0" />
          <RailAction icon="share" onPress={() => shareLink(postTitle(post), `/post/${post.id}`)} />
          {post.allowRemix && <RailAction icon="remix" />}
          <SaveAction postId={post.id} />
        </View>

        {openIndex !== null && openItems.length > 0 && (
          <Animated.View entering={panelEntering} exiting={panelExiting} style={styles.details}>
            <OutfitDetailsCard items={openItems.map((item) => toDetailItem(item, post.showPrices))} />
          </Animated.View>
        )}
      </View>

      <PostMeta
        post={post}
        username={username}
        isOwner={isOwner}
        onVote={onVote}
        voting={voting}
        onPressTag={onPressTag}
      />
    </View>
  );
}

// A generated card (recap or milestone): the paper card set down on a gray
// desk, so it reads apart from outfit photos at a glance.
function CardPost(props: PostCardProps) {
  const { post, cardName, onLike } = props;
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text variant="title" numberOfLines={1}>
          {postTitle(post)}
        </Text>
      </View>
      <View style={styles.desk}>
        <View style={styles.deskCard}>
          <MilestoneCard card={post.card!} name={cardName} />
        </View>
        <View style={styles.rail} pointerEvents="box-none">
          <RailAction icon="heart" count={String(post.likes)} active={post.likedByMe} onPress={onLike} />
          <RailAction icon="comment" count="0" />
          <RailAction icon="share" onPress={() => shareLink(postTitle(post), `/post/${post.id}`)} />
          <SaveAction postId={post.id} />
        </View>
      </View>
      <PostMeta {...props} />
    </View>
  );
}

// Author, caption, tags and poll — shared by every kind of post.
function PostMeta({ post, username, isOwner, onVote, voting, onPressTag }: Omit<PostCardProps, 'cardName' | 'onLike'>) {
  const router = useRouter();
  return (
    <View style={styles.meta}>
      <Pressable style={styles.author} onPress={() => router.push(`/user/${post.userId}`)} accessibilityRole="link">
        <Avatar profile={post.author} size={AVATAR} />
        <Text variant="label">{post.author?.handle ?? (isOwner ? username : 'archive')}</Text>
      </Pressable>
      {post.caption ? <PostCaption caption={post.caption} /> : null}
      <PostTags tags={post.hashtags} onPressTag={onPressTag} />
      {post.poll && (
        <View style={styles.poll}>
          <PostPoll poll={post.poll} isOwner={isOwner} voting={voting} onVote={onVote} />
        </View>
      )}
      <ShopLink post={post} />
    </View>
  );
}

function toDetailItem(item: ClothingItem, showPrice: boolean) {
  const price =
    showPrice && item.price !== null ? `\n$${item.price % 1 === 0 ? item.price : item.price.toFixed(2)}` : '';
  return { image: { uri: item.cutoutImageUrl ?? item.imageUrl }, label: `${item.title}${price}` };
}

// A photo sized to its own proportions at the given height.
function OutfitImage({ uri, height }: { uri: string; height: number }) {
  const [aspect, setAspect] = useState(FALLBACK_ASPECT);
  return (
    <View style={{ width: height * aspect, height }}>
      <Image
        source={{ uri }}
        style={styles.fill}
        contentFit="contain"
        onLoad={(e) => setAspect(e.source.width / e.source.height)}
      />
    </View>
  );
}

// Brand posts end with a link out: the piece's shop page when one piece in
// the post has one, otherwise the brand's site.
function ShopLink({ post }: { post: Post }) {
  if (post.author?.kind !== 'brand') return null;
  const linked = post.outfits.flatMap((po) => po.outfit.items).filter((item) => item.productUrl);
  const url = linked.length === 1 ? linked[0].productUrl : post.author.website;
  if (!url) return null;
  return (
    <Pressable style={styles.shopLink} onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Text variant="label">{linked.length === 1 ? `Shop the ${linked[0].title.toLowerCase()}` : 'Visit site'}</Text>
      <Icon name="external" />
    </Pressable>
  );
}

// Save to your Saved board; "Save to board…" is in the post's "…" menu.
function SaveAction({ postId }: { postId: string }) {
  const addToBoard = useAddToBoard();
  const [saved, setSaved] = useState(false);
  return (
    <RailAction
      icon="bookmark"
      active={saved}
      onPress={() =>
        addToBoard
          .mutateAsync({ target: { postId } })
          .then(() => setSaved(true))
          .catch((e) => Alert.alert('Couldn’t save', errorMessage(e, 'Please try again.')))
      }
    />
  );
}

// Like and comments show their counts; the rest are icon-only.
function RailAction({
  icon,
  count,
  active = false,
  onPress,
}: {
  icon: IconName;
  count?: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.railAction} onPress={onPress} disabled={!onPress} hitSlop={spacing.sm}>
      <Icon name={icon} size={18} filled={active} />
      {count !== undefined && <Text variant="mono">{count}</Text>}
    </Pressable>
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
  stage: {
    height: OUTFIT_HEIGHT,
  },
  // Centered when the photos fit; scrolls sideways when they don't.
  outfitRow: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  railSpacer: {
    width: RAIL_WIDTH,
  },
  railFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: FADE_WIDTH,
  },
  rail: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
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
  // Pops up over the lower part of the photos, clear of the rail.
  details: {
    position: 'absolute',
    left: spacing.md,
    right: RAIL_WIDTH,
    bottom: spacing.lg,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  // The gray "desk" a generated card sits on.
  desk: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    backgroundColor: colors.background.gray50,
  },
  // Set down slightly askew, like a card on a desk.
  deskCard: {
    transform: [{ rotate: '-0.8deg' }],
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
  shopLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
  },
  poll: {
    paddingTop: spacing.sm,
  },
});
