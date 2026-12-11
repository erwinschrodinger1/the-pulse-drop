import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useSession } from '@/lib/auth';
import { isNetworkError } from '@/lib/errors';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];
export type BloodGroup = Database['public']['Enums']['blood_group'];

export const bloodGroups: BloodGroup[] = [
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
];

// Loads the signed-in donor's profile, refreshing whenever the screen regains focus.
export function useProfile() {
  const { session } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const userId = session?.user.id;

  const reload = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('*, eligibility_issues, next_eligible_on, credit_balance, credits_earned')
      .eq('id', userId)
      .single();
    setFailed(!!error);
    setOffline(!!error && isNetworkError(error));
    if (data) setProfile(data);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { profile, failed, offline, reload };
}

export async function updateProfile(id: string, patch: ProfileUpdate) {
  const { error } = await supabase.from('profiles').update(patch).eq('id', id);
  if (error) throw error;
}

export const avatarUrl = (path: string | null) =>
  path ? supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : undefined;

// Uploads a new photo under a fresh name (so caches never show the old one) and drops the old file.
export async function uploadAvatar(id: string, oldPath: string | null, uri: string) {
  const path = `${id}/${Date.now()}.jpg`;
  const avatars = supabase.storage.from('avatars');
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await avatars.upload(path, body, { contentType: 'image/jpeg' });
  if (error) throw error;
  try {
    await updateProfile(id, { avatar_path: path });
  } catch (e) {
    avatars.remove([path]);
    throw e;
  }
  // Best effort: a leftover old photo only wastes storage.
  if (oldPath) avatars.remove([oldPath]);
  return path;
}

// Whole days from today until an ISO date (YYYY-MM-DD); negative once it has passed.
export function daysUntil(isoDate: string) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const today = new Date();
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - start) / 86_400_000);
}

// Local calendar date as YYYY-MM-DD (toISOString would shift it to UTC).
export const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const formatDate = (isoDate: string, language: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString(language, {
    day: 'numeric',
    month: 'short',
  });
