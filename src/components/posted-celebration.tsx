import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { type ReactNode, useEffect } from 'react';
import { Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Masthead } from '@/components/milestone-card';
import { Shine } from '@/components/shine';
import { Text } from '@/components/text';
import { useFirstName } from '@/lib/display-name';
import { colors, spacing } from '@/theme';

const EASE = Easing.out(Easing.cubic);
const WRITE_MS = 420;
// When each handwritten field starts writing in, in order.
const FIELD_STARTS = [900, 1200, 1500, 1800, 2100, 2400];
// The actions fade in once the card is filled in.
const ACTIONS_AT = 2700;
// Room under the card for "Post to feed" and "Share".
const ACTIONS_SPACE = 52 + 44 + spacing.lg * 2;
const CARD_RADIUS = 2;
const HOLE_SIZE = 12;

type PostedCelebrationProps = {
  photo: { uri: string; width: number; height: number };
  title: string;
  // The outfit's number in the archive ("Inventory N°" / "Look N°").
  lookNumber: number;
  occasion?: string;
  date: string;
  pieces: string[];
  colors: string[];
  // "Post to feed": share the new outfit as a post.
  onPostToFeed: () => void;
  // ✕: done here (opens the new outfit).
  onClose: () => void;
};

// Shown right after logging: the outfit filed like an archive inventory card,
// over a frosted-glass blur of the screen behind. The card is set down, each
// field is written in by hand, the reference image fades in, then "Post to
// feed" and "Share" (Messages and the like) appear under it.
export function PostedCelebration({
  photo,
  title,
  lookNumber,
  occasion,
  date,
  pieces,
  colors: itemColors,
  onPostToFeed,
  onClose,
}: PostedCelebrationProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const name = useFirstName();

  const backdrop = useSharedValue(0);
  const card = useSharedValue(0);
  const header = useSharedValue(0);
  const f0 = useSharedValue(0);
  const f1 = useSharedValue(0);
  const f2 = useSharedValue(0);
  const f3 = useSharedValue(0);
  const f4 = useSharedValue(0);
  const f5 = useSharedValue(0);
  const photoIn = useSharedValue(0);
  const actions = useSharedValue(0);

  useEffect(() => {
    backdrop.set(withTiming(1, { duration: 250 }));
    card.set(withDelay(120, withTiming(1, { duration: 750, easing: EASE })));
    header.set(withDelay(550, withTiming(1, { duration: 500, easing: EASE })));
    [f0, f1, f2, f3, f4, f5].forEach((field, i) =>
      field.set(withDelay(FIELD_STARTS[i], withTiming(1, { duration: WRITE_MS, easing: Easing.inOut(Easing.quad) }))),
    );
    photoIn.set(withDelay(1300, withTiming(1, { duration: 900, easing: EASE })));
    actions.set(withDelay(ACTIONS_AT, withTiming(1, { duration: 400, easing: EASE })));
    // Runs once, on mount.
  }, [backdrop, card, header, f0, f1, f2, f3, f4, f5, photoIn, actions]);

  const cardWidth = Math.min(width - spacing.xl * 2, 380);
  const cardHeight = Math.min(
    cardWidth * 1.42,
    height - insets.top - insets.bottom - spacing.xxxl * 2 - ACTIONS_SPACE,
  );

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.get() }));
  // Set down onto the desk: drifts up from below, straightening as it lands.
  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.get(),
    transform: [{ translateY: 60 * (1 - card.get()) }, { rotate: `${-4 * (1 - card.get())}deg` }],
  }));
  const headerStyle = useAnimatedStyle(() => ({ opacity: header.get() }));
  const photoStyle = useAnimatedStyle(() => ({ opacity: photoIn.get() }));
  const actionsStyle = useAnimatedStyle(() => ({
    opacity: actions.get(),
    transform: [{ translateY: 8 * (1 - actions.get()) }],
  }));

  const share = () => Share.share({ url: photo.uri, message: title });

  const piecesText = pieces.length > 0 ? pieces.join(', ') : '—';
  const colorText = itemColors.length > 0 ? itemColors.slice(0, 2).join('/').toLowerCase() : '—';

  return (
    <Animated.View style={[styles.screen, backdropStyle]}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <Animated.View style={[styles.card, { width: cardWidth, height: cardHeight }, cardStyle]}>
        <View style={styles.hole} />

        <Animated.View style={[styles.header, headerStyle]}>
          <Masthead name={name} />
          <Text variant="micro" style={styles.inventory}>
            INVENTORY N° {lookNumber}
          </Text>
        </Animated.View>

        <View style={styles.form}>
          <View style={styles.row}>
            <Field label="OUTFIT" progress={f0} flex={1}>
              {title}
            </Field>
          </View>
          <View style={styles.row}>
            <Field label="PIECES" progress={f1} flex={1}>
              {piecesText}
            </Field>
          </View>
          <View style={styles.row}>
            <Field label="OCCASION" progress={f2} flex={3}>
              {(occasion ?? '—').toLowerCase()}
            </Field>
            <Field label="LOOK N°" progress={f3} flex={2} divider>
              {String(lookNumber)}
            </Field>
          </View>
          <View style={[styles.row, styles.lastRow]}>
            <Field label="DATE" progress={f4} flex={3}>
              {date.toLowerCase()}
            </Field>
            <Field label="COLOR" progress={f5} flex={2} divider>
              {colorText}
            </Field>
          </View>
        </View>

        <View style={styles.reference}>
          <Animated.View style={[styles.photoWrap, photoStyle]}>
            <Image
              source={{ uri: photo.uri }}
              style={[styles.photo, { aspectRatio: photo.width / photo.height }]}
              contentFit="contain"
            />
          </Animated.View>
          <Text variant="micro" style={styles.referenceLabel}>
            REFERENCE IMAGE
          </Text>
        </View>
      </Animated.View>

      <Animated.View style={[styles.actions, { width: cardWidth }, actionsStyle]}>
        {/* The one shiny button: posting is the moment. */}
        <Pressable style={styles.post} onPress={onPostToFeed} accessibilityRole="button">
          <Text variant="satoshiBody" color="white">
            Post to feed
          </Text>
          <Shine width={cardWidth} band={48} />
        </Pressable>
        <Pressable onPress={share} hitSlop={spacing.sm} style={styles.share} accessibilityRole="button">
          <Text variant="label">Share</Text>
        </Pressable>
      </Animated.View>

      <Pressable
        onPress={onClose}
        hitSlop={spacing.md}
        style={[styles.close, { top: insets.top + spacing.md }]}
        accessibilityLabel="Close">
        <Icon name="close" size={12} />
      </Pressable>
    </Animated.View>
  );
}

type FieldProps = {
  label: string;
  progress: SharedValue<number>;
  flex: number;
  // Hairline on the left, separating it from the field before.
  divider?: boolean;
  children: ReactNode;
};

// One box on the card: a tiny printed label, then a handwritten value that's
// revealed left to right as if being written.
function Field({ label, progress, flex, divider, children }: FieldProps) {
  // A strip of card colour covering the value, shrinking from the left.
  const coverStyle = useAnimatedStyle(() => ({ width: `${(1 - progress.get()) * 100}%` }));
  return (
    <View style={[styles.field, { flex }, divider && styles.fieldDivider]}>
      <Text variant="micro" style={styles.fieldLabel}>
        {label}
      </Text>
      <View style={styles.valueWrap}>
        {/* Writes a little smaller when space runs out, like a person would. */}
        <Text variant="handwritten" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {children}
        </Text>
        <Animated.View style={[styles.cover, coverStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  card: {
    backgroundColor: colors.background.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
    borderRadius: CARD_RADIUS,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  hole: {
    position: 'absolute',
    top: spacing.sm,
    alignSelf: 'center',
    width: HOLE_SIZE,
    height: HOLE_SIZE,
    borderRadius: HOLE_SIZE / 2,
    backgroundColor: colors.background.gray50,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  inventory: {
    marginBottom: spacing.xs,
  },
  form: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text.black,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.text.black,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    minHeight: 30,
  },
  fieldDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.text.black,
  },
  fieldLabel: {
    marginBottom: 2,
  },
  valueWrap: {
    flex: 1,
  },
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background.white,
  },
  reference: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text.black,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  photoWrap: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    height: '100%',
    maxWidth: '100%',
  },
  referenceLabel: {
    position: 'absolute',
    left: spacing.xs,
    bottom: spacing.xs,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  post: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: spacing.md,
    backgroundColor: colors.button.black,
    overflow: 'hidden',
  },
  share: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  close: {
    position: 'absolute',
    right: spacing.xl,
  },
});
