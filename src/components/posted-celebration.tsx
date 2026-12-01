import { Image } from 'expo-image';
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

const EASE = Easing.out(Easing.cubic);
const WRITE_MS = 420;
// When each handwritten field starts writing in, in order.
const FIELD_STARTS = [900, 1200, 1500, 1800, 2100, 2400];
const STAMP_AT = 2900;
// Moves on to the new outfit this long after the stamp lands.
const HOLD_AFTER_STAMP_MS = 1300;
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
  // Called after the reveal has played (opens the new outfit).
  onDone?: () => void;
  // Preview mode: stays on screen with an ✕ until closed.
  onClose?: () => void;
};

// Shown right after posting: the outfit filed like an archive inventory card.
// The card is set down, each field is written in by hand, the reference image
// fades in, and an ARCHIVED stamp lands.
export function PostedCelebration({
  photo,
  title,
  lookNumber,
  occasion,
  date,
  pieces,
  colors: itemColors,
  onDone,
  onClose,
}: PostedCelebrationProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Latest onDone, so a re-render never restarts the animation.
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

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
  const stamp = useSharedValue(0);

  useEffect(() => {
    backdrop.set(withTiming(1, { duration: 250 }));
    card.set(withDelay(120, withTiming(1, { duration: 750, easing: EASE })));
    header.set(withDelay(550, withTiming(1, { duration: 500, easing: EASE })));
    [f0, f1, f2, f3, f4, f5].forEach((field, i) =>
      field.set(withDelay(FIELD_STARTS[i], withTiming(1, { duration: WRITE_MS, easing: Easing.inOut(Easing.quad) }))),
    );
    photoIn.set(withDelay(1300, withTiming(1, { duration: 900, easing: EASE })));
    stamp.set(
      withDelay(
        STAMP_AT,
        withTiming(1, { duration: 260, easing: Easing.out(Easing.back(2)) }, (finished) => {
          if (finished) runOnJS(scheduleDone)();
        }),
      ),
    );

    function scheduleDone() {
      setTimeout(() => doneRef.current?.(), HOLD_AFTER_STAMP_MS);
    }
    // Runs once, on mount.
  }, [backdrop, card, header, f0, f1, f2, f3, f4, f5, photoIn, stamp]);

  const cardWidth = Math.min(width - spacing.xl * 2, 380);
  const cardHeight = Math.min(cardWidth * 1.42, height - insets.top - insets.bottom - spacing.xxxl * 2);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.get() }));
  // Set down onto the desk: drifts up from below, straightening as it lands.
  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.get(),
    transform: [{ translateY: 60 * (1 - card.get()) }, { rotate: `${-4 * (1 - card.get()) - 0.6}deg` }],
  }));
  const headerStyle = useAnimatedStyle(() => ({ opacity: header.get() }));
  const photoStyle = useAnimatedStyle(() => ({ opacity: photoIn.get() }));
  const stampStyle = useAnimatedStyle(() => ({
    opacity: stamp.get(),
    transform: [{ rotate: '-12deg' }, { scale: 1.6 - 0.6 * stamp.get() }],
  }));

  const piecesText = pieces.length > 0 ? pieces.join(', ') : '—';
  const colorText = itemColors.length > 0 ? itemColors.slice(0, 2).join('/').toLowerCase() : '—';

  return (
    <Animated.View style={[styles.screen, backdropStyle]}>
      <Animated.View style={[styles.card, { width: cardWidth, height: cardHeight }, cardStyle]}>
        <View style={styles.hole} />

        <Animated.View style={[styles.header, headerStyle]}>
          <View style={styles.wordmark}>
            <Text variant="micro" style={styles.wordmarkSmall}>
              rowen
            </Text>
            <Text variant="title" style={styles.wordmarkLarge}>
              archive
            </Text>
          </View>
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
          <Animated.View style={[styles.stamp, stampStyle]} pointerEvents="none">
            <Text variant="micro" style={styles.stampText}>
              ARCHIVED
            </Text>
          </Animated.View>
        </View>
      </Animated.View>

      {onClose && (
        <Pressable
          onPress={onClose}
          hitSlop={spacing.md}
          style={[styles.close, { top: insets.top + spacing.md }]}
          accessibilityLabel="Close">
          <Icon name="close" size={12} />
        </Pressable>
      )}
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
    backgroundColor: colors.background.gray50,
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
  wordmark: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  // "rowen" set sideways against "archive", like a printed form's masthead.
  wordmarkSmall: {
    transform: [{ rotate: '-90deg' }],
    marginBottom: spacing.sm,
    marginRight: -spacing.xs,
  },
  wordmarkLarge: {
    lineHeight: 26,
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
  // Rubber stamp in black ink, set at an angle in the corner of the image box.
  stamp: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.xxl,
    borderWidth: 1.5,
    borderColor: colors.text.black,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  stampText: {
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 2,
  },
  close: {
    position: 'absolute',
    right: spacing.xl,
  },
});
