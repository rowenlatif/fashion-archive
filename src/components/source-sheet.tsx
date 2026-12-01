import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { SourceOptions } from '@/components/source-options';

type SourceSheetProps = {
  visible: boolean;
  // What's being started, e.g. "Add new top" — see SourceOptions.
  action: string;
  onClose: () => void;
  onPhotos: () => void;
  onScan: () => void;
  onLink: (url: string) => void;
};

// SourceOptions in its own bottom sheet (e.g. "Add New" in an item list). The
// chosen action runs once the sheet has closed — iOS can't open the camera,
// the photo picker or another sheet while this one is still on screen.
export function SourceSheet({ visible, action, onClose, onPhotos, onScan, onLink }: SourceSheetProps) {
  const choose = (run: () => void) => {
    onClose();
    runAfterSheetCloses(run);
  };

  return (
    <ActionSheet visible={visible} onClose={onClose}>
      {/* Remounted on each open, so it always starts on the tiles step. */}
      <SourceOptions
        key={visible ? 'open' : 'closed'}
        action={action}
        onPhotos={() => choose(onPhotos)}
        onScan={() => choose(onScan)}
        onLink={(url) => choose(() => onLink(url))}
      />
    </ActionSheet>
  );
}
