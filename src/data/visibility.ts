import type { Visibility } from '@/types/domain';

// Who sees a piece, outfit or board besides you.
export const VISIBILITY_OPTIONS: Visibility[] = ['private', 'followers', 'public'];

export const VISIBILITY_LABELS: Record<Visibility, string> = {
  private: 'Private',
  followers: 'Followers',
  public: 'Public',
};

// Closet things start private: nothing shows on your profile until you choose.
export const DEFAULT_CLOSET_VISIBILITY: Visibility = 'private';
