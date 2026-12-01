import { Stack } from 'expo-router';

import { LeaveGuard } from '@/components/leave-guard';
import { saveDraft } from '@/data/drafts';
import { OutfitDraftProvider, useOutfitDraft } from '@/data/outfit-draft';
import { toIsoDate } from '@/lib/dates';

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

// Leaving midway asks to save a draft or delete. With no photo chosen and
// nothing on the canvas there's nothing to lose, so it just closes. Editing a
// posted outfit also just closes: "save to drafts" doesn't apply.
function ExitGuard() {
  const draft = useOutfitDraft();
  const hasProgress = draft.photo !== null || draft.items.length > 0;

  return (
    <LeaveGuard
      active={hasProgress && !draft.editingOutfitId}
      isFinished={draft.isFinished}
      onSaveDraft={() =>
        saveDraft({
          kind: draft.kind,
          photo: draft.photo,
          itemIds: draft.items.map((item) => item.id),
          pieceOffsets: draft.pieceOffsets,
          canvasAspect: draft.canvasAspect,
          title: draft.title,
          tagId: draft.tagId,
          wornDate: toIsoDate(draft.date),
        })
      }
    />
  );
}
