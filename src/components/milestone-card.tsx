import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/text';
import {
  costPerWear,
  formatDollars,
  monthName,
  type CardImage,
  type CardLook,
  type MilestoneCard as Card,
} from '@/data/card-types';
import { formatOutfitDate } from '@/data/outfits';
import { colors, spacing, typography } from '@/theme';

// Generated cards (recaps and milestones) are drawn as archive index cards —
// the same paper as the post-celebration inventory card: a hole punch, a
// printed masthead, hairline form boxes with handwritten values. Outfit
// posts are photos on white; these are paper on a desk.

// Cards are laid out at one design width and scaled to fit (see CardThumb).
export const CARD_WIDTH = 300;
const CARD_RADIUS = 2;
const HOLE_SIZE = 12;
const STRIP_HEIGHT = 64;
const REFERENCE_HEIGHT = 168;
const PAIR_HEIGHT = 148;
// Podium: image and step heights for 1st, 2nd, 3rd.
const PODIUM_IMAGE = [92, 72, 58];
const PODIUM_STEP = [40, 30, 24];
// The sideways name: its run (as tall as "archive") and the line it sits on.
const NAME_LENGTH = 40;
const NAME_THICKNESS = typography.ibmMicro.lineHeight;
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const EASE = Easing.out(Easing.cubic);

type MilestoneCardProps = {
  card: Card;
  // The first name set sideways against "archive".
  name: string;
  // Plays the set-down (the post preview).
  animate?: boolean;
};

export function MilestoneCard({ card, name, animate = false }: MilestoneCardProps) {
  const settle = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate) settle.set(withTiming(1, { duration: 650, easing: EASE }));
  }, [animate, settle]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: settle.get(),
    transform: [{ translateY: 40 * (1 - settle.get()) }, { rotate: `${-3 * (1 - settle.get())}deg` }],
  }));

  return (
    <Animated.View style={[styles.card, cardStyle]}>
      <View style={styles.hole} />
      <Masthead name={name} />
      {body(card)}
    </Animated.View>
  );
}

// "rowen" set sideways, tight against "archive" and flush with the card's
// left edge. A rotated Text keeps its unrotated layout box, so it sits in a
// box the size it takes up once turned: as tall as "archive".
export function Masthead({ name }: { name: string }) {
  return (
    <View style={styles.wordmark}>
      <View style={styles.nameSlot}>
        <Text variant="micro" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.name}>
          {name}
        </Text>
      </View>
      <Text variant="title" style={styles.wordmarkLarge}>
        archive
      </Text>
    </View>
  );
}

// A card scaled down to the given width (feed tiles, suggestion rows).
export function CardThumb({ card, name, width }: { card: Card; name: string; width: number }) {
  const scale = width / CARD_WIDTH;
  const [height, setHeight] = useState(CARD_WIDTH * 1.3);
  return (
    <View style={{ width, height: height * scale, overflow: 'hidden' }} pointerEvents="none">
      <View
        style={[styles.thumbInner, { transform: [{ scale }] }]}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        <MilestoneCard card={card} name={name} />
      </View>
    </View>
  );
}

function shortDate(iso: string): string {
  // "Sat, Nov 28 2026" → "nov 28 2026"
  return formatOutfitDate(iso).split(', ')[1]?.toLowerCase() ?? iso;
}

function body(card: Card): ReactNode {
  switch (card.type) {
    case 'recap':
      return (
        <>
          <Headline title={monthName(card.month)} note={`${card.looks} looks, ${card.pieces} pieces`} />
          <Box>
            <Podium podium={card.podium} />
          </Box>
          <Box>
            <Strip images={card.strip} />
          </Box>
        </>
      );
    case 'rewear': {
      const brand = card.piece.brand?.toLowerCase();
      return (
        <>
          <Headline title={`${card.wears} wears`} note={card.piece.title.toLowerCase()} />
          <Reference image={card.piece.image} />
          {card.price !== null ? (
            <Form
              rows={[
                [
                  { label: 'PAID', value: formatDollars(card.price), flex: 1 },
                  { label: 'PER WEAR', value: costPerWear(card.price, card.wears), flex: 1 },
                ],
              ]}
            />
          ) : brand ? (
            <Form rows={[[{ label: 'BRAND', value: brand, flex: 1 }]]} />
          ) : null}
          <Box>
            <Strip images={card.strip} />
          </Box>
        </>
      );
    }
    case 'look':
      return (
        <>
          <Headline title={`N° ${card.number}`} note="looks in the archive" />
          <Reference image={card.look.image} />
          <Form
            rows={[
              [{ label: 'OUTFIT', value: (card.look.title || 'untitled').toLowerCase(), flex: 1 }],
              [
                { label: 'WORN', value: shortDate(card.look.date), flex: 1 },
                { label: 'SINCE', value: shortDate(card.since), flex: 1 },
              ],
            ]}
          />
        </>
      );
    case 'anniversary':
      return (
        <>
          <Headline
            title={card.years === 1 ? 'One year' : `${card.years} years`}
            note={`of archiving, ${card.looks} looks`}
          />
          <View style={styles.pair}>
            <PairLook look={card.first} label="N° 1" />
            <PairLook look={card.latest} label={`N° ${card.latest.number}`} />
          </View>
        </>
      );
    case 'streak':
      return (
        <>
          <Headline title={`${card.days} days`} note="logged in a row" />
          <Box>
            <Week looks={card.strip} />
          </Box>
        </>
      );
    case 'forgotten':
      return (
        <>
          <Headline title={`${card.days} ${card.days === 1 ? 'day' : 'days'}`} note={`since your ${card.piece.title.toLowerCase()}`} />
          <Reference image={card.piece.image} />
          <Form rows={[[{ label: 'LAST WORN', value: shortDate(card.lastWorn), flex: 1 }]]} />
          <Text variant="handwritten" style={styles.note}>
            time to bring it back?
          </Text>
        </>
      );
  }
}

// A serif headline with a handwritten note beside it.
function Headline({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.headline}>
      <Text variant="display" numberOfLines={1}>
        {title}
      </Text>
      {note && (
        <Text variant="handwritten" style={styles.headlineNote}>
          {note}
        </Text>
      )}
    </View>
  );
}

// A hairline box.
function Box({ children }: { children: ReactNode }) {
  return <View style={styles.box}>{children}</View>;
}

function Reference({ image }: { image: CardImage }) {
  return (
    <View style={[styles.box, styles.reference]}>
      <Image source={{ uri: image.uri }} style={styles.fill} contentFit="contain" />
    </View>
  );
}

type FieldSpec = { label: string; value: string; flex: number };

// Rows of printed labels with handwritten values, like the inventory card.
function Form({ rows }: { rows: FieldSpec[][] }) {
  return (
    <View style={styles.form}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, r === rows.length - 1 && styles.lastRow]}>
          {row.map((field, f) => (
            <View key={field.label} style={[styles.field, { flex: field.flex }, f > 0 && styles.fieldDivider]}>
              <Text variant="micro" style={styles.fieldLabel}>
                {field.label}
              </Text>
              <Text variant="handwritten" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.fieldValue}>
                {field.value}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function Strip({ images }: { images: CardImage[] }) {
  return (
    <View style={styles.strip}>
      {images.map((image, i) => (
        <Image key={`${image.path}-${i}`} source={{ uri: image.uri }} style={styles.stripImage} contentFit="contain" />
      ))}
    </View>
  );
}

// Top three pieces on hairline steps, the winner in the middle.
function Podium({ podium }: { podium: { title: string; image: CardImage; wears: number }[] }) {
  const order = [1, 0, 2].filter((rank) => podium[rank]);
  return (
    <View style={styles.podium}>
      {order.map((rank) => {
        const piece = podium[rank];
        return (
          <View key={rank} style={styles.podiumColumn}>
            <Image
              source={{ uri: piece.image.uri }}
              style={[styles.podiumImage, { height: PODIUM_IMAGE[rank] }]}
              contentFit="contain"
            />
            <Text variant="handwritten" style={styles.podiumWears}>
              ×{piece.wears}
            </Text>
            <View style={[styles.step, { height: PODIUM_STEP[rank] }]}>
              <Text variant="body">{rank + 1}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function PairLook({ look, label }: { look: CardLook; label: string }) {
  return (
    <View style={[styles.box, styles.pairBox]}>
      <Image source={{ uri: look.image.uri }} style={styles.pairImage} contentFit="contain" />
      <Text variant="micro">{label}</Text>
      <Text variant="handwritten" numberOfLines={1} adjustsFontSizeToFit>
        {shortDate(look.date)}
      </Text>
    </View>
  );
}

// One cell per day: weekday initial, the look, the date.
function Week({ looks }: { looks: CardLook[] }) {
  return (
    <View style={styles.strip}>
      {looks.map((look) => {
        const [y, m, d] = look.date.split('-').map(Number);
        return (
          <View key={look.date} style={styles.day}>
            <Text variant="micro">{WEEKDAYS[new Date(y, m - 1, d).getDay()]}</Text>
            <Image source={{ uri: look.image.uri }} style={styles.dayImage} contentFit="contain" />
            <Text variant="micro">{d}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: colors.background.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray200,
    borderRadius: CARD_RADIUS,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  thumbInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: 'top left',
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
  wordmark: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 1,
  },
  nameSlot: {
    width: NAME_THICKNESS,
    height: NAME_LENGTH,
  },
  // Turned to read bottom to top, starting level with the baseline.
  name: {
    position: 'absolute',
    width: NAME_LENGTH,
    height: NAME_THICKNESS,
    left: (NAME_THICKNESS - NAME_LENGTH) / 2,
    top: (NAME_LENGTH - NAME_THICKNESS) / 2,
    transform: [{ rotate: '-90deg' }],
  },
  wordmarkLarge: {
    lineHeight: 26,
  },
  headline: {
    gap: 0,
  },
  headlineNote: {
    marginTop: -spacing.xs,
  },
  box: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text.black,
    padding: spacing.sm,
  },
  reference: {
    height: REFERENCE_HEIGHT,
    padding: spacing.md,
  },
  fill: {
    width: '100%',
    height: '100%',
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
  fieldValue: {
    flex: 1,
  },
  strip: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  stripImage: {
    flex: 1,
    height: STRIP_HEIGHT,
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  dayImage: {
    alignSelf: 'stretch',
    height: STRIP_HEIGHT,
  },
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  podiumColumn: {
    flex: 1,
    alignItems: 'center',
  },
  podiumImage: {
    width: '100%',
  },
  podiumWears: {
    lineHeight: 20,
  },
  step: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text.black,
  },
  pair: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pairBox: {
    flex: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  pairImage: {
    width: '100%',
    height: PAIR_HEIGHT,
    marginBottom: spacing.xs,
  },
  note: {
    textAlign: 'right',
    paddingRight: spacing.xs,
  },
});
