export type ColorSwatch = {
  label: string;
  dot: { color: string } | { gradient: readonly [string, string, ...string[]] };
};

export const ITEM_COLORS: ColorSwatch[] = [
  { label: 'Black', dot: { color: '#000000' } },
  { label: 'White', dot: { color: '#FFFFFF' } },
  { label: 'Cream', dot: { color: '#F0E6D2' } },
  { label: 'Grey', dot: { color: '#9B9B9B' } },
  { label: 'Brown', dot: { color: '#8B5E3C' } },
  { label: 'Navy', dot: { color: '#1F2A44' } },
  { label: 'Red', dot: { color: '#C1392B' } },
  { label: 'Pink', dot: { color: '#E8A0BF' } },
  { label: 'Orange', dot: { color: '#E07B39' } },
  { label: 'Yellow', dot: { color: '#E8C547' } },
  { label: 'Green', dot: { color: '#4A7C59' } },
  { label: 'Blue', dot: { color: '#3B6FA0' } },
  { label: 'Purple', dot: { color: '#7B5CA5' } },
  { label: 'Metallic', dot: { color: '#C0C0C0' } },
  { label: 'Print', dot: { gradient: ['#111111', '#FFFFFF'] } },
  { label: 'Multi', dot: { gradient: ['#E63946', '#F1C40F', '#2ECC71', '#3B82F6', '#8B5CF6'] } },
];
