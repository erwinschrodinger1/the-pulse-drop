import { useCallback } from 'react';

import type { Database } from '@/lib/database.types';
import { useFocusLoad } from '@/lib/requests';
import { supabase } from '@/lib/supabase';

export type CreditReason = Database['public']['Enums']['credit_reason'];

// Display copies of the amounts awarded by the database (supabase/migrations/*_credits.sql).
export const CREDIT_AMOUNTS: Record<Exclude<CreditReason, 'redemption'>, number> = {
  donation: 30,
  request_donation: 50,
  referral_accept: 20,
  drive_join: 5,
  drive_enrolment: 10,
  drive_referral: 5,
  verification: 50,
};

export type CreditEntry = {
  id: string;
  amount: number;
  reason: CreditReason;
  created_at: string;
  donation: { place_name: string } | null;
  request: { hospital_name: string } | null;
  event: { title: string } | null;
  redemption: { offer: { title: string } | null } | null;
};

// The user's credit history, newest first, with what each award was for.
export function useCreditHistory() {
  return useFocusLoad(
    useCallback(async () => {
      const { data, error } = await supabase
        .from('credits')
        .select(
          'id, amount, reason, created_at, donation:donations(place_name), ' +
            'request:blood_requests!credits_request_id_fkey(hospital_name), ' +
            'event:events!credits_event_id_fkey(title), ' +
            'redemption:redemptions(offer:offers(title))',
        )
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as CreditEntry[];
    }, []),
  );
}

// What an entry was for: the place, hospital or drive name.
export const creditSubject = (e: CreditEntry) =>
  e.donation?.place_name ??
  e.request?.hospital_name ??
  e.event?.title ??
  e.redemption?.offer?.title ??
  null;
