import { useMyProfile } from '@/data/profiles';

// The first name printed sideways on cards ("rowen archive"): your profile's
// first name, lowercased, falling back to your handle.
export function useFirstName(): string {
  const { data: profile } = useMyProfile();
  if (!profile) return '';
  return (profile.firstName?.trim().split(/\s+/)[0] || profile.handle).toLowerCase();
}
