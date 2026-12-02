import type { ImageSource } from 'expo-image';

// Covers for the example events (supabase/seed/example_brand_events.sql),
// bundled with the app until brands upload their own (events.cover_url).

const COVERS: Record<string, ImageSource> = {
  '00000000-0000-4000-8000-00000000e002': require('@/assets/images/events/miumiu-polaroid.jpg'),
  '00000000-0000-4000-8000-00000000e007': require('@/assets/images/events/miumiu-layers.jpg'),
  '00000000-0000-4000-8000-00000000e008': require('@/assets/images/events/miumiu-sticks.jpg'),
  '00000000-0000-4000-8000-00000000e009': require('@/assets/images/events/designbysi-archive-sale.jpg'),
  '00000000-0000-4000-8000-00000000e010': require('@/assets/images/events/sandyliang-cottage.jpg'),
  '00000000-0000-4000-8000-00000000e011': require('@/assets/images/events/samoondoh-coat-rack.jpg'),
};

export function exampleCover(eventId: string): ImageSource | undefined {
  return COVERS[eventId];
}
