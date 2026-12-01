import { Stack } from 'expo-router';

import { LeaveGuard } from '@/components/leave-guard';
import { savePostDraft } from '@/data/drafts';
import { PostDraftProvider, usePostDraft } from '@/data/post-draft';

// Creating a post (black + on Feed): index (composer) ⇄ pick-outfits.
// The draft is shared by both and discarded when the composer closes.
export default function CreatePostLayout() {
  return (
    <PostDraftProvider>
      <ExitGuard />
      <Stack screenOptions={{ headerShown: false }} />
    </PostDraftProvider>
  );
}

// Leaving with outfits picked asks to save a draft or delete. Editing an
// existing post just closes (unsaved edits are dropped).
function ExitGuard() {
  const draft = usePostDraft();
  return (
    <LeaveGuard
      active={draft.outfits.length > 0 && !draft.editingPostId}
      isFinished={draft.isFinished}
      onSaveDraft={() =>
        savePostDraft({
          outfits: draft.outfits.map((o) => ({ outfitId: o.outfit.id, backPhotoUri: o.backPhotoUri })),
          caption: draft.caption,
          showItems: draft.showItems,
          poll: draft.poll,
          visibility: draft.visibility,
          showPrices: draft.showPrices,
        })
      }
    />
  );
}
