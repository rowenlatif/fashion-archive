import { Text } from '@/components/text';

type PostCaptionProps = {
  caption: string;
  onPressTag: (tag: string) => void;
};

// Caption text with its #tags in bold and tappable (they open Search).
export function PostCaption({ caption, onPressTag }: PostCaptionProps) {
  const parts = caption.split(/(#[\p{L}\p{N}_]+)/gu);
  return (
    <Text variant="label">
      {parts.map((part, i) =>
        part.startsWith('#') ? (
          <Text key={i} variant="labelBold" onPress={() => onPressTag(part)} suppressHighlighting={false}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}
