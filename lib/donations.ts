import { useCallback } from 'react';

import { useSession } from '@/lib/auth';
import type { Database } from '@/lib/database.types';
import { type BloodRequest, FIELDS, useFocusLoad } from '@/lib/requests';
import { supabase } from '@/lib/supabase';

export type Donation = Database['public']['Tables']['donations']['Row'];
export type DonationPlace = Database['public']['Enums']['donation_place'];
export type NewDonation = Database['public']['Tables']['donations']['Insert'];

export const donationPlaces: DonationPlace[] = ['hospital', 'blood_drive', 'blood_bank'];

export const COOLDOWN_DAYS = 90; // matches public.eligibility_issues

// Logged donations (newest first) and requests the donor accepted.
export function useDonationHistory() {
  const userId = useSession().session?.user.id;
  return useFocusLoad(
    useCallback(async () => {
      if (!userId) return { donations: [], accepted: [] };
      const [donations, accepted] = await Promise.all([
        supabase.from('donations').select('*').order('donated_on', { ascending: false }),
        supabase
          .from('request_donors')
          .select(`request:blood_requests(${FIELDS})`)
          .eq('donor_id', userId)
          .order('created_at', { ascending: false }),
      ]);
      if (donations.error) throw donations.error;
      if (accepted.error) throw accepted.error;
      return {
        donations: donations.data,
        // A request the team took down is no longer visible, so it comes back as null.
        accepted: (accepted.data as unknown as { request: BloodRequest | null }[])
          .map((a) => a.request)
          .filter((r): r is BloodRequest => !!r),
      };
    }, [userId]),
  );
}

export async function logDonation(donation: NewDonation) {
  const { error } = await supabase.from('donations').insert(donation);
  if (error) throw error;
}

export async function deleteDonation(id: string) {
  const { error } = await supabase.from('donations').delete().eq('id', id);
  if (error) throw error;
}
