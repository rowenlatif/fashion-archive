import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { EVENT_TYPES } from '@/data/event-types';
import { useOutfitDraft } from '@/data/outfit-draft';
import { useOutfit } from '@/data/outfits';
import { errorMessage } from '@/lib/error-message';
import { photoFromLink } from '@/lib/prepare-photo';
import { colors, spacing } from '@/theme';

// Entry point for editing a posted outfit (the edit button on its detail
// page): loads the outfit into the draft, then opens the outfit "home".
export default function EditOutfitLoader() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { loadForEdit } = useOutfitDraft();
  const { data: outfit, error: loadError } = useOutfit(id);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!outfit || started.current) return;
    started.current = true;
    const tagId = EVENT_TYPES.find((tag) => outfit.tags.includes(tag.label))?.id ?? null;
    // A freeform collage reopens as its canvas (its stored photo is just a
    // snapshot of the arrangement); a model outfit needs its photo's shape.
    (outfit.kind === 'freeform' ? Promise.resolve(null) : photoFromLink(outfit.photoUrl))
      .then((photo) => {
        loadForEdit(outfit, photo, tagId);
        router.replace('/log-outfit/build');
      })
      .catch((e) => setError(errorMessage(e, 'Couldn’t open this outfit.')));
  }, [outfit, loadForEdit, router]);

  const message = error ?? (loadError ? errorMessage(loadError, 'Couldn’t open this outfit.') : null);

  return (
    <View style={styles.screen}>
      {message ? (
        <Text variant="label" color="gray">
          {message}
        </Text>
      ) : (
        <ActivityIndicator />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background.white,
  },
});
