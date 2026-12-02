import { Icon } from '@/components/icon';
import type { Profile } from '@/data/profiles';

// The seal beside a verified account's name. `bold` beside a bold name, so
// the seal's line matches the letters.
export function VerifiedBadge({
  profile,
  size = 14,
  bold = false,
}: {
  profile: Profile | null | undefined;
  size?: number;
  bold?: boolean;
}) {
  if (!profile?.verified) return null;
  return <Icon name="verified" size={size} weight={bold ? 1.7 : 1} />;
}
