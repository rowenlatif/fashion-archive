import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { BottomBlur } from '@/components/bottom-blur';
import { Button } from '@/components/button';
import { DottedRule } from '@/components/dotted-rule';
import { PosterTicket } from '@/components/event-ticket';
import { FlowHeader } from '@/components/flow-header';
import { Track } from '@/components/glass-tab-bar';
import { Icon, type IconName } from '@/components/icon';
import { RsvpCelebration } from '@/components/rsvp-celebration';
import { Text } from '@/components/text';
import { VerifiedBadge } from '@/components/verified-badge';
import { useAddEventMedia, useEventMedia, useRemoveEventMedia, type EventMedia } from '@/data/event-media';
import { useMarkEventViewed } from '@/data/event-prefs';
import {
  RSVP_LABELS,
  eventDates,
  eventPlace,
  eventStatus,
  shortTime,
  useEvent,
  useMutualIds,
  useSetRsvp,
  type RsvpStatus,
} from '@/data/events';
import { useItems } from '@/data/items';
import { useOutfits } from '@/data/outfits';
import { displayName, useProfile } from '@/data/profiles';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker } from '@/hooks/use-image-picker';
import { useSession } from '@/hooks/use-session';
import { errorMessage } from '@/lib/error-message';
import { shareLink } from '@/lib/share-link';
import { colors, iconSizes, radii, shadows, spacing, typography } from '@/theme';
import type { ClothingItem } from '@/types/domain';

const GUEST_AVATAR = 32;
const MAX_FACES = 6;
const ACTIVITY_PREVIEW = 6;
const FITS_PREVIEW = 4;
const HAULS_PREVIEW = 2;
const FIT_WIDTH = 132;
const HAUL_PIECE = 36;
const ALBUM_COLUMNS = 3;
// The same footprint for all three, so they sit evenly.
const RSVPS: { status: RsvpStatus; icon: IconName }[] = [
  { status: 'going', icon: 'sparkle' },
  { status: 'maybe', icon: 'crescent' },
  { status: 'not', icon: 'declined' },
];
const RSVP_BAR = 48 + spacing.sm * 2;

type AddKind = 'fit' | 'haul';

// One event, Partiful-style:
//   the ticket; who's hosting; when, what time, where, the dress code;
//   what it is; a link out; the guest list (mutuals first); fits, hauls and
//   the album from people who went; then activity.
// Your RSVP lives in a glass bar along the bottom.
export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data: event, isLoading } = useEvent(id);
  const { data: mutuals = [] } = useMutualIds();
  const { data: media = [] } = useEventMedia(id);
  const setRsvp = useSetRsvp();
  const markViewed = useMarkEventViewed();
  const addMedia = useAddEventMedia();
  const { pickFromLibrary } = useImagePicker();
  const [adding, setAdding] = useState<AddKind | null>(null);
  const [tagging, setTagging] = useState<string | null>(null);
  const [viewing, setViewing] = useState<AlbumPhoto | null>(null);
  const [mine, setMine] = useState<{ kind: AddKind; media: EventMedia[] } | null>(null);
  const [showAllFits, setShowAllFits] = useState(false);
  const [showAllHauls, setShowAllHauls] = useState(false);
  const removeMedia = useRemoveEventMedia();
  const { session } = useSession();
  const me = session?.user.id;
  const [menuOpen, setMenuOpen] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    if (id) markViewed(id);
    // Once per event opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!event) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <FlowHeader title="" onBack={goBack} />
        </View>
        <Text variant="label" color="gray" style={styles.padded}>
          {isLoading ? '' : 'This event isn’t available.'}
        </Text>
      </SafeAreaView>
    );
  }

  const contentWidth = width - spacing.md * 2;
  const status = eventStatus(event);
  const past = status === 'recent';
  const started = status !== 'upcoming';
  const went = event.myRsvp === 'going';
  // Mutuals first.
  const guests = [...event.goingIds].sort((a, b) => Number(mutuals.includes(b)) - Number(mutuals.includes(a)));
  const mutualCount = guests.filter((g) => mutuals.includes(g)).length;
  const fits = media.filter((m): m is Extract<EventMedia, { kind: 'fit' }> => m.kind === 'fit');
  const hauls = media.filter((m): m is Extract<EventMedia, { kind: 'haul' }> => m.kind === 'haul');
  const photos = media.filter((m): m is Extract<EventMedia, { kind: 'photo' }> => m.kind === 'photo');
  const haulsBy = groupBy(hauls, (h) => h.userId);
  // You can share once it's started, if you said you'd go.
  const canShare = went && started;

  const answer = (next: RsvpStatus) => {
    const clearing = event.myRsvp === next;
    setRsvp
      .mutateAsync({ eventId: event.id, status: clearing ? null : next })
      .then(() => !clearing && next === 'going' && setCelebrating(true))
      .catch((e) => Alert.alert('Couldn’t save your RSVP', errorMessage(e, 'Please try again.')));
  };

  // Pick a photo, then tag who's in it before it's added.
  const addPhoto = async () => {
    const photo = await pickFromLibrary();
    if (photo) setTagging(photo.uri);
  };
  const savePhoto = (taggedIds: string[]) => {
    if (!tagging) return;
    addMedia
      .mutateAsync({ eventId: event.id, kind: 'photo', uris: [tagging], taggedIds })
      .then(() => setTagging(null))
      .catch((e) => Alert.alert('Couldn’t add the photo', errorMessage(e, 'Please try again.')));
  };

  // Your own fit or haul: post it, or take it off the event.
  const removeMine = () => {
    if (!mine) return;
    const ids = mine.media.map((m) => m.id);
    setMine(null);
    runAfterSheetCloses(() =>
      Alert.alert(mine.kind === 'fit' ? 'Remove your fit?' : 'Remove your haul?', undefined, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            removeMedia
              .mutateAsync({ ids })
              .catch((e) => Alert.alert('Couldn’t remove it', errorMessage(e, 'Please try again.'))),
        },
      ]),
    );
  };
  const postMine = () => {
    const fit = mine?.media[0];
    setMine(null);
    if (fit && fit.kind === 'fit') {
      runAfterSheetCloses(() => router.push({ pathname: '/create-post', params: { outfit: fit.outfit.id } }));
    }
  };

  // Activity: RSVPs and shares, newest first.
  const activity = [
    ...event.rsvps
      .filter((r) => r.status !== 'not')
      .map((r) => ({
        key: `r-${r.userId}`,
        userId: r.userId,
        at: r.at,
        text: r.status === 'going' ? 'is going' : 'might go',
      })),
    ...media.map((m) => ({
      key: `m-${m.id}`,
      userId: m.userId,
      at: m.at,
      text: m.kind === 'fit' ? 'shared their fit' : m.kind === 'haul' ? 'added to their haul' : 'added a photo',
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader
          title=""
          onBack={goBack}
          action={
            <Pressable onPress={() => setMenuOpen(true)} hitSlop={spacing.md} accessibilityLabel="More">
              <Icon name="more" />
            </Pressable>
          }
        />
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + (past ? spacing.xxxl : RSVP_BAR + spacing.huge) },
        ]}>
        <View style={styles.top}>
          {/* The ticket, inset from the screen edges. */}
          <View style={styles.ticketWrap}>
            <PosterTicket event={event} width={contentWidth - spacing.lg * 2} showInfo={false} onPress={() => {}} />
          </View>
          <Host id={event.hostId} />
          <View style={styles.details}>
            <Detail icon="calendar" label="Date" value={eventDates(event)} />
            <Detail icon="time" label="Time" value={shortTime(event.startsAt)} />
            {eventPlace(event) ? (
              <Detail
                icon="location"
                label="Location"
                value={eventPlace(event)}
                onPress={() => Linking.openURL(`http://maps.apple.com/?q=${encodeURIComponent(eventPlace(event))}`)}
              />
            ) : null}
            {event.dressCode ? <Detail icon="hanger" label="Dress code" value={event.dressCode} /> : null}
          </View>
          {event.description ? <Text variant="label">{event.description}</Text> : null}
          {event.url && (
            <Pressable style={styles.site} onPress={() => Linking.openURL(event.url!)} accessibilityRole="link">
              <Text variant="label" color="gray">
                Visit site
              </Text>
              <Icon name="external" color="gray" />
            </Pressable>
          )}
        </View>

        <DottedRule style={styles.divider} />

        {/* Guest list. */}
        <Section title="Guest list">
          <Pressable
            style={styles.guests}
            onPress={() => guests.length && router.push({ pathname: '/event-guests/[id]', params: { id: event.id } })}>
            <View style={styles.faces}>
              {guests.slice(0, MAX_FACES).map((guestId, i) => (
                <Face key={guestId} id={guestId} first={i === 0} />
              ))}
            </View>
            <View style={styles.guestText}>
              <Text variant="label">
                {guests.length === 0 ? (past ? 'No RSVPs' : 'No one yet') : `${guests.length} going`}
                {event.maybeCount ? `  •  ${event.maybeCount} maybe` : ''}
              </Text>
              {mutualCount > 0 && (
                <Text variant="mono" color="gray">
                  {mutualCount === 1 ? '1 mutual' : `${mutualCount} mutuals`}
                </Text>
              )}
            </View>
            {guests.length > 0 && <Icon name="chevron" rotation={270} color="gray" />}
          </Pressable>
        </Section>

        {/* Fits: what people wore, newest first. Shown only once there are
            some, or when you can add yours. */}
        {(fits.length > 0 || canShare) && (
          <Section
            title="Fits"
            action={canShare ? <AddLink label="Add your fit" onPress={() => setAdding('fit')} /> : undefined}>
            {fits.length === 0 ? (
              <Hint text="Nothing yet. Add what you wore." />
            ) : (
              <>
                <View style={styles.fitGrid}>
                  {(showAllFits ? fits : fits.slice(0, FITS_PREVIEW)).map((fit) => (
                    <FitCard
                      key={fit.id}
                      userId={fit.userId}
                      uri={fit.outfit.photoUrl}
                      width={(contentWidth - spacing.md) / 2}
                      onPress={fit.userId === me ? () => setMine({ kind: 'fit', media: [fit] }) : undefined}
                    />
                  ))}
                </View>
                {fits.length > FITS_PREVIEW && (
                  <ShowMore open={showAllFits} onPress={() => setShowAllFits((v) => !v)} />
                )}
              </>
            )}
          </Section>
        )}

        {/* Hauls: each person's pieces, as a receipt; newest first. */}
        {(hauls.length > 0 || canShare) && (
          <Section
            title="Hauls"
            action={canShare ? <AddLink label="Add your haul" onPress={() => setAdding('haul')} /> : undefined}>
            {hauls.length === 0 ? (
              <Hint text="Nothing yet. Add what you picked up." />
            ) : (
              <>
                {(showAllHauls ? haulsBy : haulsBy.slice(0, HAULS_PREVIEW)).map(([userId, entries]) => (
                  <Receipt
                    key={userId}
                    userId={userId}
                    items={entries.map((e) => e.item)}
                    onMore={userId === me ? () => setMine({ kind: 'haul', media: entries }) : undefined}
                  />
                ))}
                {haulsBy.length > HAULS_PREVIEW && (
                  <ShowMore open={showAllHauls} onPress={() => setShowAllHauls((v) => !v)} />
                )}
              </>
            )}
          </Section>
        )}

        {/* Album: photos with the people and brands in them tagged. */}
        {(photos.length > 0 || canShare) && (
          <Section title="Album" action={canShare ? <AddLink label="Add photos" onPress={addPhoto} /> : undefined}>
            {photos.length === 0 ? (
              <Hint text="Nothing yet. Add your photos and tag who's in them." />
            ) : (
              <Album photos={photos} width={contentWidth} onOpen={setViewing} />
            )}
          </Section>
        )}

        {/* Activity. */}
        {activity.length > 0 && (
          <Section title="Activity">
            <View style={styles.activityList}>
              {activity.slice(0, ACTIVITY_PREVIEW).map((a) => (
                <ActivityRow key={a.key} userId={a.userId} text={a.text} at={a.at} />
              ))}
            </View>
          </Section>
        )}
      </ScrollView>

      <BottomBlur />

      {/* RSVP: a glass bar like the tab bar. */}
      {!past && (
        <View style={[styles.rsvpWrap, { bottom: insets.bottom + spacing.sm }]}>
          <Track>
            <View style={styles.rsvpRow}>
              {RSVPS.map(({ status: s, icon }) => {
                const selected = event.myRsvp === s;
                return (
                  <Pressable
                    key={s}
                    style={[styles.rsvp, selected && styles.rsvpSelected]}
                    onPress={() => answer(s)}
                    disabled={setRsvp.isPending}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}>
                    <Icon name={icon} size={iconSizes.row} color={selected ? 'white' : 'black'} />
                    <Text variant="label" color={selected ? 'white' : 'black'}>
                      {RSVP_LABELS[s]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Track>
        </View>
      )}

      <ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
        <MenuRow
          icon="share"
          label="Share link"
          onPress={() => {
            setMenuOpen(false);
            runAfterSheetCloses(() => shareLink(event.title, `/event/${event.id}`));
          }}
        />
        <MenuRow icon="calendar" label="Add to calendar" onPress={() => Alert.alert('Coming soon')} />
        {event.url && (
          <MenuRow
            icon="external"
            label="Visit site"
            onPress={() => {
              setMenuOpen(false);
              Linking.openURL(event.url!);
            }}
          />
        )}
      </ActionSheet>

      <AddSheet kind={adding} eventId={event.id} onClose={() => setAdding(null)} />
      <TagPhotoSheet
        uri={tagging}
        candidates={[event.hostId, ...event.goingIds.filter((g) => g !== me)]}
        onClose={() => setTagging(null)}
        onAdd={savePhoto}
        adding={addMedia.isPending}
      />
      <PhotoViewer photo={viewing} onClose={() => setViewing(null)} />
      <ActionSheet
        visible={mine !== null}
        onClose={() => setMine(null)}
        title={mine?.kind === 'fit' ? 'Your fit' : 'Your haul'}>
        {mine?.kind === 'fit' && <MenuRow icon="feed" label="Post to feed" onPress={postMine} />}
        <MenuRow
          icon="trash"
          label={mine?.kind === 'fit' ? 'Remove from event' : 'Remove haul'}
          destructive
          onPress={removeMine}
        />
      </ActionSheet>
      <RsvpCelebration event={event} visible={celebrating} onDone={() => setCelebrating(false)} />
    </SafeAreaView>
  );
}

function groupBy<T>(list: T[], key: (t: T) => string): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const t of list) map.set(key(t), [...(map.get(key(t)) ?? []), t]);
  return [...map.entries()];
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text variant="title">{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

function Hint({ text }: { text: string }) {
  return (
    <Text variant="mono" color="gray">
      {text}
    </Text>
  );
}

// An outlined "+ Add your fit" button.
function AddLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.addLink} onPress={onPress} hitSlop={spacing.sm} accessibilityRole="button">
      <Icon name="plus" size={iconSizes.inline} />
      <Text variant="mono">{label}</Text>
    </Pressable>
  );
}

// "Show more" / "Show less", centered under a list.
function ShowMore({ open, onPress }: { open: boolean; onPress: () => void }) {
  return (
    <Pressable style={styles.showMore} onPress={onPress} hitSlop={spacing.sm} accessibilityRole="button">
      <Text variant="mono" color="gray">
        {open ? 'Show less' : 'Show more'}
      </Text>
      <Icon name="chevron" size={iconSizes.inline} color="gray" rotation={open ? 180 : 0} />
    </Pressable>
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
      <View style={styles.menuIcon}>
        <Icon name={icon} color={destructive ? 'red' : 'black'} />
      </View>
      <Text variant="label" color={destructive ? 'red' : undefined}>
        {label}
      </Text>
    </Pressable>
  );
}

function Face({ id, first }: { id: string; first: boolean }) {
  const router = useRouter();
  const { data: profile } = useProfile(id);
  return (
    <Pressable onPress={() => router.push(`/user/${id}`)} style={[styles.face, !first && styles.faceOverlap]}>
      <Avatar profile={profile} size={GUEST_AVATAR} />
    </Pressable>
  );
}

// What someone wore: the outfit tall, their face and name under it. Yours
// opens a menu (post it, or take it off the event).
function FitCard({
  userId,
  uri,
  width,
  onPress,
}: {
  userId: string;
  uri: string;
  width: number;
  onPress?: () => void;
}) {
  const router = useRouter();
  const { data: profile } = useProfile(userId);
  return (
    <Pressable style={{ width }} onPress={onPress ?? (() => router.push(`/user/${userId}`))}>
      <View style={[styles.fitImage, { height: width / 0.7 }]}>
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
      </View>
      <View style={styles.fitWho}>
        <Avatar profile={profile} size={18} />
        <Text variant="mono" numberOfLines={1} style={styles.fitName}>
          {profile ? displayName(profile) : ''}
        </Text>
        {onPress && <Icon name="more" size={iconSizes.inline} />}
      </View>
    </Pressable>
  );
}

// One person's haul, printed as a receipt: a header, a line per piece (its
// name, a dotted leader and the price, sitting on the picture's baseline),
// and the total.
function Receipt({ userId, items, onMore }: { userId: string; items: ClothingItem[]; onMore?: () => void }) {
  const { data: profile } = useProfile(userId);
  const total = items.reduce((sum, i) => sum + (i.price ?? 0), 0);
  const money = (n: number) => `$${n % 1 === 0 ? n : n.toFixed(2)}`;
  return (
    <View style={styles.receiptWrap}>
      <View style={styles.receipt}>
        {onMore && (
          <Pressable style={styles.receiptMore} onPress={onMore} hitSlop={spacing.md} accessibilityLabel="Your haul">
            <Icon name="more" />
          </Pressable>
        )}
        {/* Whose it is, printed at the top like a shop's name. */}
        <Text style={styles.receiptTitle}>{profile ? displayName(profile) : ''}</Text>
        <Text variant="mono" color="gray" style={styles.receiptCount}>
          @{profile?.handle ?? ''}
        </Text>
        <DottedRule />
        <View style={styles.receiptItems}>
          {items.map((item) => (
            <View key={item.id} style={[styles.receiptLine, styles.receiptLineBottom]}>
              <View style={styles.receiptPiece}>
                <Image
                  source={{ uri: item.cutoutImageUrl ?? item.imageUrl }}
                  style={styles.fill}
                  contentFit="contain"
                />
              </View>
              <Text variant="mono" numberOfLines={1} style={styles.receiptItem}>
                {item.title}
              </Text>
              <View style={styles.leader}>
                <DottedRule />
              </View>
              <Text variant="mono">{item.price !== null ? money(item.price) : '—'}</Text>
            </View>
          ))}
        </View>
        <DottedRule />
        <View style={styles.receiptLine}>
          <Text style={styles.receiptTotal}>Total</Text>
          <Text style={styles.receiptTotalAmount}>{total > 0 ? money(total) : '—'}</Text>
        </View>
        <Text variant="mono" color="gray" style={styles.receiptCount}>
          {items.length === 1 ? '1 piece' : `${items.length} pieces`}
        </Text>
      </View>
    </View>
  );
}

type AlbumPhoto = Extract<EventMedia, { kind: 'photo' }>;

// The album: the first photo full width, the rest three across. A small tag
// mark shows when someone's tagged; tap a photo to see it with its tags.
function Album({
  photos,
  width,
  onOpen,
}: {
  photos: AlbumPhoto[];
  width: number;
  onOpen: (photo: AlbumPhoto) => void;
}) {
  const [first, ...rest] = photos;
  const cell = (width - spacing.xs * (ALBUM_COLUMNS - 1)) / ALBUM_COLUMNS;
  const photo = (p: AlbumPhoto, style: object) => (
    <Pressable key={p.id} onPress={() => onOpen(p)}>
      <Image source={{ uri: p.uri }} style={style} contentFit="cover" />
      {p.taggedIds.length > 0 && (
        <View style={styles.tagMark}>
          <Icon name="profile" size={iconSizes.inline} color="white" />
          <Text variant="mono" color="white">
            {p.taggedIds.length}
          </Text>
        </View>
      )}
    </Pressable>
  );
  return (
    <View style={styles.album}>
      {photo(first, [styles.albumLead, { height: width * 0.7 }])}
      {rest.length > 0 && (
        <View style={styles.albumGrid}>
          {rest.map((p) => photo(p, [styles.albumCell, { width: cell, height: cell }]))}
        </View>
      )}
    </View>
  );
}

// A photo, big, over a glass blur, with who's tagged in it. Tap anywhere to close.
function PhotoViewer({ photo, onClose }: { photo: AlbumPhoto | null; onClose: () => void }) {
  const { width } = useWindowDimensions();
  return (
    <Modal visible={photo !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <BlurView intensity={60} tint="default" style={StyleSheet.absoluteFill} />
      <View style={styles.viewerVeil} pointerEvents="none" />
      <Pressable style={styles.viewer} onPress={onClose} accessibilityLabel="Close">
        {photo && (
          <>
            <Image
              source={{ uri: photo.uri }}
              style={[styles.viewerImage, { width: width - spacing.lg * 2, height: (width - spacing.lg * 2) * 1.2 }]}
              contentFit="contain"
            />
            {photo.taggedIds.length > 0 && (
              <View style={styles.viewerTags}>
                {photo.taggedIds.map((id) => (
                  <TagChip key={id} id={id} />
                ))}
              </View>
            )}
          </>
        )}
      </Pressable>
    </Modal>
  );
}

function TagChip({ id, selected, onPress }: { id: string; selected?: boolean; onPress?: () => void }) {
  const router = useRouter();
  const { data: profile } = useProfile(id);
  return (
    <Pressable
      style={[styles.tagChip, selected === false && styles.tagChipIdle, selected && styles.tagChipSelected]}
      onPress={onPress ?? (() => router.push(`/user/${id}`))}>
      <Avatar profile={profile} size={18} />
      <Text variant="mono" color={selected ? 'white' : 'black'}>
        {profile ? displayName(profile) : ''}
      </Text>
    </Pressable>
  );
}

// After picking a photo: tag who's in it (the guest list and the host), then add.
function TagPhotoSheet({
  uri,
  candidates,
  onClose,
  onAdd,
  adding,
}: {
  uri: string | null;
  candidates: string[];
  onClose: () => void;
  onAdd: (taggedIds: string[]) => void;
  adding: boolean;
}) {
  const [tagged, setTagged] = useState<string[]>([]);
  return (
    <ActionSheet
      visible={uri !== null}
      onClose={() => {
        setTagged([]);
        onClose();
      }}
      title="Tag people and brands">
      {uri && <Image source={{ uri }} style={styles.tagPreview} contentFit="cover" />}
      <View style={styles.tagRow}>
        {candidates.map((id) => (
          <TagChip
            key={id}
            id={id}
            selected={tagged.includes(id)}
            onPress={() => setTagged((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))}
          />
        ))}
      </View>
      <Button
        label={adding ? 'Adding…' : 'Add to album'}
        size="large"
        disabled={adding}
        onPress={() => {
          onAdd(tagged);
          setTagged([]);
        }}
      />
    </ActionSheet>
  );
}

function ActivityRow({ userId, text, at }: { userId: string; text: string; at: Date }) {
  const router = useRouter();
  const { data: profile } = useProfile(userId);
  return (
    <Pressable style={styles.activity} onPress={() => router.push(`/user/${userId}`)}>
      <Avatar profile={profile} size={28} />
      <Text variant="label" style={styles.activityText} numberOfLines={1}>
        <Text variant="labelBold">{profile ? displayName(profile) : ''}</Text> {text}
      </Text>
      <Text variant="mono" color="gray">
        {ago(at)}
      </Text>
    </Pressable>
  );
}

// "now", "5m", "3h", "2d", "Nov 20".
function ago(date: Date): string {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / 1440)}d`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// A detail: its icon in a small gray square, a small label, then the value.
function Detail({
  icon,
  label,
  value,
  onPress,
}: {
  icon: IconName;
  label: string;
  value: string;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.detail} onPress={onPress} disabled={!onPress}>
      <View style={styles.detailIcon}>
        <Icon name={icon} size={iconSizes.row} />
      </View>
      <View style={styles.detailText}>
        <Text variant="mono" color="gray">
          {label}
        </Text>
        <Text variant="label">{value}</Text>
      </View>
      {onPress && <Icon name="external" size={iconSizes.inline} color="gray" />}
    </Pressable>
  );
}

// "Hosted by" — the first thing under the ticket.
function Host({ id }: { id: string }) {
  const router = useRouter();
  const { data: host } = useProfile(id);
  if (!host) return null;
  return (
    <Pressable style={styles.host} onPress={() => router.push(`/user/${id}`)}>
      <Avatar profile={host} size={40} />
      <View style={styles.detailText}>
        <Text variant="mono" color="gray">
          Hosted by
        </Text>
        <View style={styles.hostName}>
          <Text variant="labelBold">{displayName(host)}</Text>
          <VerifiedBadge profile={host} size={iconSizes.row} bold />
        </View>
      </View>
      <Icon name="chevron" rotation={270} color="gray" />
    </Pressable>
  );
}

// Pick outfits (your fit) or pieces (your haul) to share to the event.
function AddSheet({ kind, eventId, onClose }: { kind: AddKind | null; eventId: string; onClose: () => void }) {
  const { data: outfits = [] } = useOutfits();
  const { data: items = [] } = useItems();
  const addMedia = useAddEventMedia();
  const [picked, setPicked] = useState<string[]>([]);
  const tiles =
    kind === 'fit'
      ? outfits.map((o) => ({ id: o.id, uri: o.photoUrl }))
      : items.map((i) => ({ id: i.id, uri: i.cutoutImageUrl ?? i.imageUrl }));

  const close = () => {
    setPicked([]);
    onClose();
  };

  const done = async () => {
    if (!kind) return;
    try {
      await addMedia.mutateAsync(
        kind === 'fit' ? { eventId, kind, outfitIds: picked } : { eventId, kind, itemIds: picked },
      );
      close();
    } catch (e) {
      Alert.alert('Couldn’t add them', errorMessage(e, 'Please try again.'));
    }
  };

  return (
    <ActionSheet
      visible={kind !== null}
      onClose={close}
      title={kind === 'fit' ? 'What did you wear?' : 'What did you pick up?'}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickRow}>
        {tiles.map((t) => {
          const selected = picked.includes(t.id);
          return (
            <Pressable
              key={t.id}
              style={[styles.pick, selected && styles.pickSelected]}
              onPress={() => setPicked((p) => (selected ? p.filter((x) => x !== t.id) : [...p, t.id]))}>
              <Image source={{ uri: t.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Pressable>
          );
        })}
      </ScrollView>
      <Button
        label={picked.length ? `Add (${picked.length})` : 'Add'}
        size="large"
        onPress={done}
        disabled={picked.length === 0 || addMedia.isPending}
      />
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    paddingRight: spacing.lg,
  },
  padded: {
    paddingHorizontal: spacing.md,
  },
  // Generous space between sections.
  content: {
    gap: spacing.huge,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  top: {
    gap: spacing.xl,
  },
  host: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.tile,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.gray50,
  },
  detailText: {
    flex: 1,
    gap: 2,
  },
  site: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ticketWrap: {
    alignItems: 'center',
  },
  details: {
    gap: spacing.xs,
  },
  hostName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  guestText: {
    flex: 1,
    gap: 2,
  },
  // Closer to Visit site than the sections below are to each other.
  divider: {
    marginTop: -(spacing.huge - spacing.xl),
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  addLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
    borderRadius: radii.tile,
  },
  showMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  fitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  receiptMore: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    zIndex: 1,
  },
  // The same space above the first piece as under the last.
  receiptItems: {
    gap: spacing.md,
    marginVertical: spacing.sm,
    paddingVertical: spacing.md,
  },
  // Name, leader and price sit on the picture's bottom edge.
  receiptLineBottom: {
    alignItems: 'flex-end',
  },
  tagMark: {
    position: 'absolute',
    left: spacing.sm,
    bottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radii.tile,
    backgroundColor: colors.background.blackOverlay,
  },
  viewerVeil: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background.grayVeil,
  },
  viewer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  viewerImage: {
    borderRadius: radii.tile,
  },
  viewerTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  tagPreview: {
    width: '100%',
    height: 200,
    borderRadius: radii.tile,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  // A filled chip, no outline: face and name.
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.md,
    paddingLeft: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    backgroundColor: colors.background.white,
  },
  tagChipSelected: {
    backgroundColor: colors.background.black,
  },
  // In the tagging sheet (on white), unpicked chips are gray.
  tagChipIdle: {
    backgroundColor: colors.background.gray50,
  },
  guests: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  faces: {
    flexDirection: 'row',
  },
  face: {
    borderWidth: 2,
    borderColor: colors.background.white,
    borderRadius: GUEST_AVATAR,
  },
  faceOverlap: {
    marginLeft: -spacing.sm,
  },
  bleed: {
    marginHorizontal: -spacing.md,
  },
  fitRow: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  fit: {
    width: FIT_WIDTH,
    gap: spacing.sm,
  },
  fitImage: {
    height: FIT_WIDTH / 0.6,
    borderRadius: radii.tile,
    overflow: 'hidden',
    backgroundColor: colors.background.gray50,
  },
  fitWho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  fitName: {
    flexShrink: 1,
  },
  receiptWrap: {
    alignSelf: 'stretch',
    borderRadius: radii.tile,
    backgroundColor: colors.background.white,
    ...shadows.ticket,
  },
  receipt: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  receiptTitle: {
    ...typography.satoshiLabelBold,
    textAlign: 'center',
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: colors.ticket.ink,
  },
  receiptLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  receiptPiece: {
    width: HAUL_PIECE,
    height: HAUL_PIECE,
  },
  receiptItem: {
    flexShrink: 1,
  },
  // The dotted leader between a piece and its price; clipped to its space.
  leader: {
    flex: 1,
    minWidth: spacing.md,
    overflow: 'hidden',
  },
  receiptTotal: {
    ...typography.satoshiLabelBold,
    flex: 1,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.ticket.ink,
  },
  receiptTotalAmount: {
    ...typography.satoshiLabelBold,
    color: colors.ticket.ink,
  },
  receiptCount: {
    textAlign: 'center',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  album: {
    gap: spacing.xs,
  },
  albumLead: {
    width: '100%',
    borderRadius: radii.tile,
  },
  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  albumCell: {
    borderRadius: radii.tile,
  },
  activityList: {
    gap: spacing.md,
  },
  activity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  activityText: {
    flex: 1,
  },
  rsvpWrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
  },
  rsvpRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  rsvp: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: 40,
    borderRadius: 20,
  },
  rsvpSelected: {
    backgroundColor: colors.background.black,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  menuIcon: {
    width: 16,
    alignItems: 'center',
  },
  pickRow: {
    gap: spacing.sm,
  },
  pick: {
    width: 84,
    height: 112,
    borderRadius: radii.tile,
    overflow: 'hidden',
    backgroundColor: colors.background.gray50,
    borderWidth: 2,
    borderColor: colors.background.gray50,
  },
  pickSelected: {
    borderColor: colors.text.black,
  },
});
