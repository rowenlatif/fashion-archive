import { Text } from '@/components/text';

type PostCaptionProps = {
  caption: string;
  onPressTag: (tag: string) => void;
};

// Caption text. Any #tags written in it read quietly in gray (like the tags
// line) and are tappable — they open Search.
export function PostCaption({ caption, onPressTag }: PostCaptionProps) {
  const parts = caption.split(/(#[\p{L}\p{N}_]+)/gu);
  return (
    <Text variant="label">
      {parts.map((part, i) =>
        part.startsWith('#') ? (
          <Text key={i} variant="label" color="gray" onPress={() => onPressTag(part)}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}
