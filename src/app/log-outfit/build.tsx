import { Redirect, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CategoryChips } from '@/components/category-chips';
import { FlowHeader } from '@/components/flow-header';
import { Icon } from '@/components/icon';
import { OutfitPreview } from '@/components/outfit-preview';
import { hasBasicPieces, useOutfitDraft } from '@/data/outfit-draft';
import { useDeleteOutfit } from '@/data/outfits';
import { useGoBack } from '@/hooks/use-go-back';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing } from '@/theme';

// Step 2: the outfit "home". The full-body photo sits front and center with
// every added piece floating around it; each category chip opens that
// category's list to pick from the closet or add something new. When editing
// a posted outfit, this is also where it can be deleted.
export default function BuildOutfitScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const draft = useOutfitDraft();
  const { photo, items, editingOutfitId } = draft;
  const deleteOutfit = useDeleteOutfit();
  // Posting needs the basics: a dress, or a top and a bottom.
  const ready = hasBasicPieces(items);

  // Reached without a photo (e.g. reload mid-flow) — start over at step 1.
  if (!photo) return <Redirect href="/log-outfit" />;

  const confirmDelete = () => {
    if (!editingOutfitId) return;
    Alert.alert('Delete this outfit?', 'The pieces stay in your wardrobe.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteOutfit.mutateAsync(editingOutfitId);
            // The outfit's detail page is gone too — return to the library.
            draft.markFinished();
            router.dismissTo('/');
          } catch (e) {
            Alert.alert('Couldn’t delete this outfit', errorMessage(e, 'Please try again.'));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <FlowHeader
          title={editingOutfitId ? 'Edit Outfit' : 'Log an Outfit'}
          onBack={goBack}
          leading={
            editingOutfitId &&
            (deleteOutfit.isPending ? (
              <ActivityIndicator />
            ) : (
              <Pressable onPress={confirmDelete} hitSlop={spacing.sm} accessibilityLabel="Delete outfit">
                <Icon name="trash" />
              </Pressable>
            ))
          }
          action={
            <Button
              label="Next"
              size="small"
              onPress={() => router.push('/log-outfit/details')}
              disabled={!ready}
            />
          }
        />
      </View>
      <OutfitPreview photo={photo} items={items} style={styles.preview} />
      <CategoryChips
        onPress={(category) => router.push({ pathname: '/log-outfit/[category]', params: { category } })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    paddingTop: spacing.md,
  },
  preview: {
    flex: 1,
    marginVertical: spacing.lg,
  },
});
