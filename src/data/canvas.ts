import type { CanvasColor, CanvasPattern, CanvasStyle, StickerKind } from '@/types/domain';

// Freeform canvas options: backgrounds, patterns and the sticker sheet.

export const DEFAULT_CANVAS: CanvasStyle = { color: 'white', pattern: 'none', stickers: [], showPalette: false };

export const CANVAS_COLORS: { value: CanvasColor; label: string }[] = [
  { value: 'white', label: 'White' },
  { value: 'cream', label: 'Cream' },
  { value: 'blush', label: 'Blush' },
  { value: 'sky', label: 'Sky' },
  { value: 'sage', label: 'Sage' },
  { value: 'butter', label: 'Butter' },
  { value: 'ink', label: 'Ink' },
];

export const CANVAS_PATTERNS: { value: CanvasPattern; label: string }[] = [
  { value: 'none', label: 'Plain' },
  { value: 'grid', label: 'Grid' },
  { value: 'dots', label: 'Dots' },
  { value: 'lines', label: 'Lined' },
];

// How each sticker is drawn: a symbol, a handwritten word, or a printed tag.
export type StickerStyle = 'symbol' | 'handwritten' | 'tag';
export const STICKERS: { kind: StickerKind; text: string; style: StickerStyle }[] = [
  // \uFE0E: draw as a plain glyph, not a color emoji.
  { kind: 'heart', text: '♥\uFE0E', style: 'symbol' },
  { kind: 'star', text: '★\uFE0E', style: 'symbol' },
  { kind: 'sparkle', text: '✦', style: 'symbol' },
  { kind: 'flower', text: '✿', style: 'symbol' },
  { kind: 'smile', text: '☺\uFE0E', style: 'symbol' },
  { kind: 'ootd', text: 'OOTD', style: 'tag' },
  { kind: 'new-in', text: 'NEW IN', style: 'tag' },
  { kind: 'vintage', text: 'VINTAGE', style: 'tag' },
  { kind: 'obsessed', text: 'obsessed', style: 'handwritten' },
  { kind: 'xo', text: 'xo', style: 'handwritten' },
];

export function stickerOf(kind: StickerKind) {
  return STICKERS.find((s) => s.kind === kind) ?? STICKERS[0];
}

// New stickers land near the middle, a little scattered so several don't stack.
export function newSticker(kind: StickerKind, count: number) {
  const angle = count * 2.4;
  return {
    id: `${kind}-${Date.now()}`,
    kind,
    x: 0.5 + Math.cos(angle) * 0.18,
    y: 0.45 + Math.sin(angle) * 0.18,
  };
}
