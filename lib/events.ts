import { useCallback } from 'react';

import { useSession } from '@/lib/auth';
import type { Database } from '@/lib/database.types';
import { endOfToday, kmBetween, useFocusLoad, useNearestFirst } from '@/lib/requests';
import { supabase } from '@/lib/supabase';

type Row = Database['public']['Tables']['events']['Row'];
export type BloodEvent = Row & {
  venue_point: { lat: number; lng: number };
  going_count: number;
  going: boolean;
  km_away: number | null;
};

export const EVENT_RADIUS_KM = 30; // "Blood drives within 30 km", the default
export type When = 'any' | 'today' | 'week';

// Latest start time that passes the Today / This week filter.
export function startsBy(when: When) {
  if (when === 'any') return null;
  const end = endOfToday();
  if (when === 'week') end.setDate(end.getDate() + 6);
  return end;
}
const FIELDS = '*,venue_point,going_count,going,km_away';

const rows = <T>({ data, error }: { data: unknown; error: unknown }) => {
  if (error) throw error;
  return data as T;
};

export function useNearbyEvents(radiusKm: number) {
  return useFocusLoad(
    useCallback(
      async () =>
        rows<BloodEvent[]>(
          await supabase.rpc('nearby_events', { radius_km: radiusKm }).select(FIELDS),
        ),
      [radiusKm],
    ),
  );
}

// Every upcoming drive, nearest first from the current location (home if location is off).
export function useAllEvents(active: boolean, when: When) {
  return useNearestFirst(
    active,
    useCallback(
      async (here: [number, number] | null, from: number, to: number) => {
        let query = supabase
          .rpc('events_by_distance', here ? { lng: here[0], lat: here[1] } : {})
          .select(FIELDS);
        const by = startsBy(when);
        if (by) query = query.lte('starts_at', by.toISOString());
        const page = rows<BloodEvent[]>(await query.range(from, to));
        return here
          ? page.map((e) => ({
              ...e,
              km_away: kmBetween(here, [e.venue_point.lng, e.venue_point.lat]),
            }))
          : page;
      },
      [when],
    ),
  );
}

// Upcoming drives the user joined, any distance.
export function useGoingEvents() {
  return useFocusLoad(
    useCallback(
      async () =>
        rows<BloodEvent[]>(
          await supabase
            .from('events')
            .select(FIELDS)
            .eq('going', true)
            .eq('status', 'approved')
            .gt('ends_at', new Date().toISOString())
            .order('starts_at'),
        ),
      [],
    ),
  );
}

// No id (a new drive) loads nothing.
export function useEvent(id?: string) {
  return useFocusLoad(
    useCallback(async () => {
      if (!id) return null;
      return rows<BloodEvent>(
        await supabase.from('events').select(FIELDS).eq('id', id).single(),
      );
    }, [id]),
  );
}

// Every drive the user organised, newest first, whatever its status.
export function useHostedHistory() {
  const userId = useSession().session?.user.id;
  return useFocusLoad(
    useCallback(async () => {
      if (!userId) return [];
      return rows<BloodEvent[]>(
        await supabase
          .from('events')
          .select(FIELDS)
          .eq('host_id', userId)
          .order('starts_at', { ascending: false }),
      );
    }, [userId]),
  );
}

// `referrer` is the sharer id from the link the user opened, if any (earns them credits).
export async function joinEvent(id: string, referrer?: string) {
  rows(
    await supabase
      .from('event_attendees')
      .insert({ event_id: id, referred_by: referrer ?? null }),
  );
}

export async function leaveEvent(id: string, userId: string) {
  rows(
    await supabase
      .from('event_attendees')
      .delete()
      .eq('event_id', id)
      .eq('user_id', userId),
  );
}

export async function cancelEvent(id: string) {
  rows(await supabase.rpc('cancel_event', { event: id }));
}

export const bannerUrl = (path: string | null) =>
  path
    ? supabase.storage.from('event-banners').getPublicUrl(path).data.publicUrl
    : undefined;

export type NewEvent = Pick<
  Row,
  'title' | 'about' | 'starts_at' | 'ends_at' | 'venue' | 'venue_address' | 'goal'
> & { venue_location: string }; // EWKT

async function uploadBanner(userId: string, uri: string) {
  const path = `${userId}/${Date.now()}.jpg`;
  const body = await (await fetch(uri)).arrayBuffer();
  const upload = await supabase.storage
    .from('event-banners')
    .upload(path, body, { contentType: 'image/jpeg' });
  if (upload.error) throw upload.error;
  return path;
}

// Saves changes; a new banner replaces the old file only once the row points at it.
export async function updateEvent(
  e: Pick<Row, 'id' | 'host_id' | 'banner_path'>,
  changes: NewEvent,
  newBannerUri?: string,
) {
  const banner_path = newBannerUri
    ? await uploadBanner(e.host_id, newBannerUri)
    : e.banner_path;
  // Row security turns a refused edit (ended, not the host) into zero rows, not an error.
  const { data, error: failed } = await supabase
    .from('events')
    .update({ ...changes, banner_path })
    .eq('id', e.id)
    .select('id');
  const error = failed ?? (data?.length ? null : new Error('not_editable'));
  const bucket = supabase.storage.from('event-banners');
  if (error) {
    if (newBannerUri && banner_path) bucket.remove([banner_path]);
    throw error;
  }
  if (newBannerUri && e.banner_path) bucket.remove([e.banner_path]);
}

export async function createEvent(userId: string, event: NewEvent, bannerUri?: string) {
  const banner_path = bannerUri ? await uploadBanner(userId, bannerUri) : null;
  const { error } = await supabase.from('events').insert({ ...event, banner_path });
  if (error) {
    if (banner_path) supabase.storage.from('event-banners').remove([banner_path]);
    throw error;
  }
}

// "10:00 AM – 4:00 PM", for rows that already show the date.
export function eventTimes(e: Pick<Row, 'starts_at' | 'ends_at'>, language: string) {
  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' });
  return `${time(e.starts_at)} – ${time(e.ends_at)}`;
}

// "Sat, 4 Jan · 10:00 AM – 4:00 PM"
export function eventWhen(e: Pick<Row, 'starts_at' | 'ends_at'>, language: string) {
  const start = new Date(e.starts_at);
  const end = new Date(e.ends_at);
  const time = (d: Date) =>
    d.toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' });
  const day = start.toLocaleDateString(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return start.toDateString() === end.toDateString()
    ? `${day} · ${time(start)} – ${time(end)}`
    : `${day} ${time(start)} – ${end.toLocaleDateString(language, { day: 'numeric', month: 'short' })}`;
}
