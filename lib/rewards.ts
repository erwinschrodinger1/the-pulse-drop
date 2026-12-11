import { useCallback } from 'react';

import type { Database } from '@/lib/database.types';
import { useFocusLoad } from '@/lib/requests';
import { supabase } from '@/lib/supabase';

export type Offer = Database['public']['Tables']['offers']['Row'];
export type Redemption = Database['public']['Tables']['redemptions']['Row'] & {
  offer: Pick<Offer, 'title' | 'partner' | 'terms'> | null;
};

// Live offers (row security hides inactive and expired ones), cheapest first,
// and the user's redeemed codes, newest first.
export function useRewards() {
  return useFocusLoad(
    useCallback(async () => {
      const [offers, redemptions] = await Promise.all([
        supabase.from('offers').select('*').order('cost'),
        supabase
          .from('redemptions')
          .select('*, offer:offers(title, partner, terms)')
          .order('created_at', { ascending: false }),
      ]);
      if (offers.error) throw offers.error;
      if (redemptions.error) throw redemptions.error;
      return {
        offers: offers.data,
        redemptions: redemptions.data as unknown as Redemption[],
      };
    }, []),
  );
}

// Throws with `hint` set to unavailable | sold_out | limit | not_enough.
export async function redeemOffer(id: string) {
  const { data, error } = await supabase.rpc('redeem_offer', { offer: id });
  if (error) throw error;
  return data as Database['public']['Tables']['redemptions']['Row'];
}
