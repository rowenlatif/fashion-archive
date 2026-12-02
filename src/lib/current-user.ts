import { supabase } from '@/lib/supabase';

// The signed-in user's id, from the local session (no network round trip).
export async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Not signed in');
  return id;
}
