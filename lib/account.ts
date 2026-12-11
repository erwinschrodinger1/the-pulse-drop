import { supabase } from '@/lib/supabase';

// Every bucket where a user keeps files, in a folder named after their id.
const BUCKETS = ['avatars', 'kyc', 'requisitions', 'event-banners'];

// Deletes the signed-in user's account. Files first (SQL can't delete stored files), so a
// failure stops before the account is gone and nothing private is left behind; then the
// account itself, which takes every database row tied to it.
export async function deleteAccount(userId: string) {
  for (const bucket of BUCKETS) {
    const store = supabase.storage.from(bucket);
    const { data, error } = await store.list(userId, { limit: 1000 });
    if (error) throw error;
    if (data.length) {
      const removed = await store.remove(data.map((f) => `${userId}/${f.name}`));
      if (removed.error) throw removed.error;
    }
  }
  const { error } = await supabase.rpc('delete_account');
  if (error) throw error;
  // The session belongs to a deleted user now; clear it on this device.
  await supabase.auth.signOut({ scope: 'local' });
}
