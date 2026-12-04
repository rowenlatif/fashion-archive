import { Image } from 'expo-image';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Alert, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { ColorDot } from '@/components/color-dot';
import { DottedRule } from '@/components/dotted-rule';
import { FlowHeader } from '@/components/flow-header';
import { HangTag } from '@/components/hang-tag';
import { Icon, type IconName } from '@/components/icon';
import { ItemDetailsSheet } from '@/components/item-details-sheet';
import {
  EMPTY_ITEM_FORM,
  formatPriceInput,
  isItemFormComplete,
  parsePrice,
  parseProductUrl,
  type ItemFormValues,
} from '@/components/item-form';
import { Text } from '@/components/text';
import { useDeleteItem, useItem, useUpdateItem } from '@/data/items';
import { displayName, useProfile } from '@/data/profiles';
import { DEFAULT_CLOSET_VISIBILITY, VISIBILITY_LABELS } from '@/data/visibility';
import { useGoBack } from '@/hooks/use-go-back';
import { useSession } from '@/hooks/use-session';
import { errorMessage } from '@/lib/error-message';
import { colors, iconSizes, spacing, typography } from '@/theme';
import { CATEGORY_LABELS, ITEM_CATEGORIES } from '@/types/domain';

const TAG_SHARE = 0.8;
const RISE = 48;
const TAG_MAX = 340;
const IMAGE_ASPECT = 1.1;
const BOX = 10;

// One piece, printed as a vintage hang tag that rises over a frosted blur of
// the screen behind (tap outside it, or ✕, to put it away): its number, the photo on black,
// then a "description" form — category ticked off a printed list, color,
// brand, how often it's worn — and the price on a line at the bottom.
// Your own pieces have Edit and Delete in the "…" menu.
export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { session } = useSession();
  const { data, isLoading } = useItem(id);
  const { data: owner } = useProfile(data?.ownerId);
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState<ItemFormValues | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const tagWidth = Math.min(width * TAG_SHARE, TAG_MAX);
  // The tag eases up a little and fades in — no bounce.
  const lift = useSharedValue(0);
  useEffect(() => {
    lift.set(withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }));
  }, [lift]);
  const rise = useAnimatedStyle(() => ({
    opacity: lift.get(),
    transform: [{ translateY: (1 - lift.get()) * RISE }],
  }));
  const isMine = !!data && data.ownerId === session?.user.id;

  if (!data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <FlowHeader title="" onBack={goBack} />
        </View>
        <Text variant="label" color="gray" style={styles.padded}>
          {isLoading ? '' : 'This piece isn’t available.'}
        </Text>
      </SafeAreaView>
    );
  }

  const { item, wornOn } = data;
  const number = item.id.replace(/\D/g, '').slice(-5).padStart(5, '0');
  const lastWorn = wornOn[0]
    ? new Date(`${wornOn[0]}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  const startEdit = () => {
    setEditError(null);
    setEditing({
      title: item.title,
      brand: item.brand ?? '',
      color: item.color,
      price: formatPriceInput(item.price),
      visibility: item.visibility ?? DEFAULT_CLOSET_VISIBILITY,
      productUrl: item.productUrl ?? '',
    });
  };

  const saveEdit = async () => {
    if (!editing || !isItemFormComplete(editing)) return;
    try {
      await updateItem.mutateAsync({
        id: item.id,
        title: editing.title.trim(),
        brand: editing.brand.trim(),
        price: parsePrice(editing.price),
        visibility: editing.visibility,
        productUrl: parseProductUrl(editing.productUrl),
        color: editing.color!,
        category: item.category,
      });
      setEditing(null);
    } catch (e) {
      setEditError(errorMessage(e, 'Couldn’t save this piece.'));
    }
  };

  const confirmDelete = () =>
    Alert.alert(`Delete “${item.title}”?`, 'This removes it from your closet and any outfits it’s in.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deleteItem
            .mutateAsync(item.id)
            .then(goBack)
            .catch((e) => Alert.alert('Couldn’t delete it', errorMessage(e, 'Please try again.'))),
      },
    ]);

  return (
    <SafeAreaView style={styles.overlay} edges={['top']}>
      {/* Frosted glass over whatever was behind; tap it to put the tag away. */}
      <BlurView intensity={60} tint="default" style={StyleSheet.absoluteFill} />
      <View style={styles.veil} pointerEvents="none" />
      <Pressable style={StyleSheet.absoluteFill} onPress={goBack} accessibilityLabel="Close" />
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={spacing.md} accessibilityLabel="Close">
          <Icon name="close" size={iconSizes.row} />
        </Pressable>
        {isMine && (
          <Pressable onPress={() => setMenuOpen(true)} hitSlop={spacing.md} accessibilityLabel="More">
            <Icon name="more" size={iconSizes.row} />
          </Pressable>
        )}
      </View>
      <Animated.ScrollView
        style={rise}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.huge }]}>
        <HangTag style={{ width: tagWidth }}>
          <View style={styles.tag}>
            <View style={styles.number}>
              <Text style={styles.numberMark}>N°</Text>
              <Text style={styles.numberDigits}>{number}</Text>
            </View>

            <View style={[styles.photo, { height: (tagWidth - spacing.lg * 2) * IMAGE_ASPECT }]}>
              <Image source={{ uri: item.cutoutImageUrl ?? item.imageUrl }} style={styles.fill} contentFit="contain" />
            </View>

            <View style={styles.descriptionHead}>
              <Text style={styles.description}>Description</Text>
              <DottedRule />
            </View>

            <Field label="Piece">
              <Text variant="label">{item.title}</Text>
            </Field>
            <Field label="Type">
              <View style={styles.boxes}>
                {ITEM_CATEGORIES.map((c) => (
                  <Box key={c} label={CATEGORY_LABELS[c].singular} checked={c === item.category} />
                ))}
              </View>
            </Field>
            <Field label="Color">
              <View style={styles.inline}>
                <ColorDot color={item.color} />
                <Text variant="label">{item.color}</Text>
              </View>
            </Field>
            {item.brand ? (
              <Field label="Brand">
                <Text variant="label">{item.brand}</Text>
              </Field>
            ) : null}
            <Field label="Worn">
              <Text variant="label">
                {wornOn.length === 0 ? 'Not yet' : wornOn.length === 1 ? 'Once' : `${wornOn.length} times`}
                {lastWorn ? `   last ${lastWorn}` : ''}
              </Text>
            </Field>
            {isMine && (
              <Field label="Seen by">
                {(item.visibility ?? DEFAULT_CLOSET_VISIBILITY) === 'private' ? (
                  <Icon name="lock" size={iconSizes.row} />
                ) : (
                  <Text variant="label">{VISIBILITY_LABELS[item.visibility ?? DEFAULT_CLOSET_VISIBILITY]}</Text>
                )}
              </Field>
            )}

            {/* Price, written on a line. */}
            <View style={styles.priceRow}>
              <Text variant="mono" color="gray">
                Price
              </Text>
              <View style={styles.priceLine}>
                <Text variant="label" style={styles.priceValue}>
                  {item.price !== null ? `$${item.price % 1 === 0 ? item.price : item.price.toFixed(2)}` : ''}
                </Text>
                <DottedRule />
              </View>
            </View>

            <View style={styles.maker}>
              <Text variant="mono" color="gray" style={styles.makerSmall}>
                From the archive of
              </Text>
              <Text style={styles.makerName}>{owner ? displayName(owner) : ''}</Text>
            </View>
          </View>
        </HangTag>
      </Animated.ScrollView>

      <ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
        <MenuRow
          icon="edit"
          label="Edit piece"
          onPress={() => {
            setMenuOpen(false);
            runAfterSheetCloses(startEdit);
          }}
        />
        <MenuRow
          icon="trash"
          label="Delete piece"
          destructive
          onPress={() => {
            setMenuOpen(false);
            runAfterSheetCloses(confirmDelete);
          }}
        />
      </ActionSheet>

      <ItemDetailsSheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        heading={`Edit ${CATEGORY_LABELS[item.category].singular.toLowerCase()}`}
        imageUri={item.cutoutImageUrl ?? item.imageUrl}
        category={item.category}
        values={editing ?? EMPTY_ITEM_FORM}
        onChange={setEditing}
        onSave={saveEdit}
        saveLabel="Save changes"
        saving={updateItem.isPending}
        error={editError}
      />
    </SafeAreaView>
  );
}

// A printed label on the left, the answer on the right, a dotted line under.
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.fieldWrap}>
      <View style={styles.field}>
        <Text variant="mono" color="gray" style={styles.fieldLabel}>
          {label}
        </Text>
        <View style={styles.fieldValue}>{children}</View>
      </View>
      <DottedRule />
    </View>
  );
}

// A printed tick box, like the tag's year / origin boxes.
function Box({ label, checked }: { label: string; checked: boolean }) {
  return (
    <View style={styles.boxRow}>
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked && <Icon name="check" size={8} color="white" />}
      </View>
      <Text variant="mono" color={checked ? 'black' : 'gray'}>
        {label}
      </Text>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  destructive = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.menuRow} onPress={onPress}>
      <Icon name={icon} size={iconSizes.inline} color={destructive ? 'red' : 'black'} />
      <Text variant="label" color={destructive ? 'red' : undefined}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.gray50,
  },
  overlay: {
    flex: 1,
  },
  veil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background.grayVeil,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  padded: {
    paddingHorizontal: spacing.md,
  },
  content: {
    alignItems: 'center',
    paddingTop: spacing.lg,
  },
  tag: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  number: {
    alignItems: 'center',
  },
  numberMark: {
    ...typography.instrumentTitle,
    color: colors.text.black,
  },
  numberDigits: {
    ...typography.satoshiLabelBold,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: 3,
    color: colors.text.black,
  },
  photo: {
    padding: spacing.lg,
    backgroundColor: colors.background.lightGray,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  descriptionHead: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  description: {
    ...typography.ibmBody,
    textAlign: 'center',
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: colors.text.black,
  },
  fieldWrap: {
    gap: spacing.sm,
  },
  field: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  fieldLabel: {
    width: 64,
    paddingTop: 2,
  },
  fieldValue: {
    flex: 1,
  },
  boxes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: spacing.xs,
  },
  boxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  box: {
    width: BOX,
    height: BOX,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text.black,
  },
  boxChecked: {
    backgroundColor: colors.text.black,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  priceLine: {
    flex: 1,
  },
  priceValue: {
    paddingLeft: spacing.sm,
  },
  maker: {
    alignItems: 'center',
    paddingTop: spacing.lg,
  },
  makerSmall: {
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  makerName: {
    ...typography.instrumentTitle,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: colors.text.black,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
