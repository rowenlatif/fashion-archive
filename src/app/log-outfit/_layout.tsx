import { Stack, useNavigation } from 'expo-router';
import { usePreventRemove, type NavigationAction } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Text } from '@/components/text';
import { saveDraft } from '@/data/drafts';
import { OutfitDraftProvider, useOutfitDraft } from '@/data/outfit-draft';
import { toIsoDate } from '@/lib/dates';
import { spacing } from '@/theme';

// Logging an outfit, step by step:
//   index (pick photo) → build (outfit "home") ⇄ [category] (pick items)
//   → details (title, occasion, date) → post.
// Editing a posted outfit enters at `edit`, which loads it and opens build.
// The draft is shared by every step and discarded when the flow closes.
export default function LogOutfitLayout() {
  return (
    <OutfitDraftProvider>
      <ExitGuard />
      <Stack screenOptions={{ headerShown: false }} />
    </OutfitDraftProvider>
  );
}

// Leaving the flow midway (back button or swipe) asks whether to save the
// outfit as a draft or delete it. Before a photo is chosen there's nothing to
// lose, so it just closes.
function ExitGuard() {
  const navigation = useNavigation();
  const draft = useOutfitDraft();
  const [pendingExit, setPendingExit] = useState<NavigationAction | null>(null);
  const [saving, setSaving] = useState(false);

  // Editing a posted outfit just closes — nothing is lost that wasn't saved
  // already, and "save to drafts" doesn't apply.
  usePreventRemove(draft.photo !== null && !draft.editingOutfitId, ({ data }) => {
    if (draft.isFinished()) navigation.dispatch(data.action);
    else setPendingExit(data.action);
  });

  const leave = () => {
    if (!pendingExit) return;
    const action = pendingExit;
    setPendingExit(null);
    navigation.dispatch(action);
  };

  const onSave = async () => {
    if (!draft.photo) return;
    setSaving(true);
    try {
      await saveDraft({
        photo: draft.photo,
        itemIds: draft.items.map((item) => item.id),
        title: draft.title,
        tagId: draft.tagId,
        wornDate: toIsoDate(draft.date),
      });
      leave();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ActionSheet visible={pendingExit !== null} onClose={() => setPendingExit(null)}>
      <Pressable style={styles.option} onPress={onSave} disabled={saving}>
        <Text variant="label">{saving ? 'Saving…' : 'Save to drafts'}</Text>
      </Pressable>
      <Pressable style={styles.option} onPress={leave} disabled={saving}>
        <Text variant="label" color="red">
          Delete
        </Text>
      </Pressable>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  option: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
});
