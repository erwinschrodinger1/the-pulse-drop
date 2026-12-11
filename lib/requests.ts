import { useFocusEffect } from 'expo-router';
import type { TFunction } from 'i18next';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useSession } from '@/lib/auth';
import { isNetworkError } from '@/lib/errors';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type Row = Database['public']['Tables']['blood_requests']['Row'];
export type Urgency = Database['public']['Enums']['request_urgency'];
export type BloodRequest = Row & {
  hospital_point: { lat: number; lng: number };
  donor_count: number;
  accepted: boolean;
  compatible: boolean;
  distance_km: number | null;
};
export type Contact = {
  name: string;
  phone: string | null;
  is_requester: boolean;
  donor_id: string | null; // set on the family's view of their donors
  confirmed: boolean; // the family confirmed this donor donated
};

export const urgencies: Urgency[] = ['critical', 'urgent', 'planned'];
export const radiiKm = [5, 10, 30] as const;

// Free vector tiles, no API key. Attribution stays on as the OpenStreetMap licence requires.
export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

export const FIELDS = '*,hospital_point,donor_count,accepted,compatible,distance_km';

// Loads on focus so lists refresh when coming back from a detail screen.
export function useFocusLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const current = useRef(load);
  current.current = load;
  // A new query (e.g. another radius) starts empty rather than showing the old results,
  // and late answers to an old query are dropped.
  useEffect(() => {
    setData(undefined);
    setFailed(false);
  }, [load]);
  const reload = useCallback(async () => {
    try {
      const result = await load();
      if (current.current !== load) return;
      setData(result);
      setFailed(false);
      setOffline(false);
    } catch (e) {
      if (current.current !== load) return;
      setFailed(true);
      setOffline(isNetworkError(e));
    }
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { data, failed, offline, reload };
}

const rows = <T>({ data, error }: { data: unknown; error: unknown }) => {
  if (error) throw error;
  return data as T;
};

export function useNearbyRequests(radiusKm: number) {
  return useFocusLoad(
    useCallback(
      async () =>
        rows<BloodRequest[]>(
          await supabase.rpc('nearby_requests', { radius_km: radiusKm }).select(FIELDS),
        ),
      [radiusKm],
    ),
  );
}

const PAGE = 20;

// Straight-line km between two [lng, lat] points (haversine), rounded like distance_km.
export function kmBetween(
  [lng1, lat1]: [number, number],
  [lng2, lat2]: [number, number],
) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

async function currentLngLat(): Promise<[number, number] | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const { coords } = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return [coords.longitude, coords.latitude];
  } catch {
    return null;
  }
}

type LngLat = [number, number];

// Pages through a nearest-first list. Finds the current location first (null if location is
// off, so the database falls back to home). `fetchPage` holds the filters; a new one restarts.
export function useNearestFirst<T>(
  active: boolean,
  fetchPage: (here: LngLat | null, from: number, to: number) => Promise<T[]>,
) {
  const [here, setHere] = useState<LngLat | null>();
  const [items, setItems] = useState<T[]>([]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const generation = useRef(0); // drops pages from before a filter change

  useEffect(() => {
    if (active && here === undefined) currentLngLat().then(setHere);
  }, [active, here]);

  const load = useCallback(
    async (from: number, gen: number) => {
      if (here === undefined) return;
      setLoading(true);
      try {
        const page = await fetchPage(here, from, from + PAGE - 1);
        if (gen !== generation.current) return;
        setItems((prev) => (from === 0 ? page : [...prev, ...page]));
        setDone(page.length < PAGE);
        setFailed(false);
      } catch (e) {
        if (gen === generation.current) {
          setFailed(true);
          setOffline(isNetworkError(e));
        }
      } finally {
        if (gen === generation.current) setLoading(false);
      }
    },
    [here, fetchPage],
  );

  const reload = useCallback(() => {
    generation.current += 1;
    setDone(false);
    load(0, generation.current);
  }, [load]);

  useEffect(() => {
    if (active && here !== undefined) reload();
  }, [active, here, reload]);

  const loadMore = () => {
    if (!loading && !done && !failed) load(items.length, generation.current);
  };

  return {
    items,
    loading,
    failed,
    offline,
    locating: active && here === undefined,
    reload,
    loadMore,
  };
}

export const endOfToday = () => {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return end;
};

// Every open request, nearest first from the current location (home if location is off).
// Filters run in the database so paging stays correct.
export function useAllRequests(
  active: boolean,
  filters: { compatibleOnly: boolean; todayOnly: boolean; excludeRequester?: string },
) {
  const { compatibleOnly, todayOnly, excludeRequester } = filters;
  return useNearestFirst(
    active,
    useCallback(
      async (here: LngLat | null, from: number, to: number) => {
        let query = supabase
          .rpc('requests_by_distance', here ? { lng: here[0], lat: here[1] } : {})
          .select(FIELDS);
        if (compatibleOnly) query = query.eq('compatible', true);
        if (todayOnly) query = query.lte('needed_by', endOfToday().toISOString());
        if (excludeRequester) query = query.neq('requester_id', excludeRequester);
        const page = rows<BloodRequest[]>(await query.range(from, to));
        // Show distance from where the user is now, not from home.
        return here
          ? page.map((r) => ({
              ...r,
              distance_km: kmBetween(here, [r.hospital_point.lng, r.hospital_point.lat]),
            }))
          : page;
      },
      [compatibleOnly, todayOnly, excludeRequester],
    ),
  );
}

export function useMyRequests() {
  const userId = useSession().session?.user.id;
  return useFocusLoad(
    useCallback(async () => {
      if (!userId) return [];
      return rows<BloodRequest[]>(
        await supabase
          .from('blood_requests')
          .select(FIELDS)
          .eq('requester_id', userId)
          .in('status', ['pending', 'approved'])
          .order('needed_by'),
      );
    }, [userId]),
  );
}

// No id (a new request) loads nothing.
export function useRequest(id?: string) {
  return useFocusLoad(
    useCallback(async () => {
      if (!id) return null;
      const [request, contacts] = await Promise.all([
        supabase.from('blood_requests').select(FIELDS).eq('id', id).single(),
        supabase.rpc('request_contacts', { request: id }),
      ]);
      return {
        request: rows<BloodRequest>(request),
        contacts: rows<Contact[]>(contacts),
      };
    }, [id]),
  );
}

// Throws with `hint` set to not_open | own_request | not_eligible | incompatible | full.
// `referrer` is the sharer id from the link the donor opened, if any.
export async function acceptRequest(id: string, referrer?: string) {
  rows(await supabase.rpc('accept_request', { request: id, referrer }));
}

export async function releaseRequest(id: string) {
  rows(await supabase.rpc('release_request', { request: id }));
}

export async function cancelRequest(id: string) {
  rows(await supabase.rpc('cancel_request', { request: id }));
}

// The family has enough blood: the request leaves everyone's lists.
export async function closeRequest(id: string) {
  rows(await supabase.rpc('close_request', { request: id }));
}

// The family confirms a donor gave blood; this earns the donor the request bonus.
export async function confirmDonation(id: string, donorId: string) {
  rows(await supabase.rpc('confirm_donation', { request: id, donor: donorId }));
}

export type RequestChanges = Omit<NewRequest, 'blood_group'>;

// Throws with hint 'units_below_donors' if units drop below the donors who accepted.
export async function updateRequest(id: string, changes: RequestChanges) {
  const { data, error } = await supabase
    .from('blood_requests')
    .update(changes)
    .eq('id', id)
    .select('id');
  if (error) throw error;
  // Row security turns a refused edit (closed, not yours) into zero rows, not an error.
  if (!data?.length) throw new Error('not_editable');
}

export type NewRequest = {
  patient_name: string;
  blood_group: Row['blood_group'];
  units: number;
  needed_by: string;
  hospital_name: string;
  hospital_address: string | null;
  hospital_location: string; // EWKT
  urgency: Urgency;
};

export async function createRequest(
  userId: string,
  request: NewRequest,
  photoUri: string,
) {
  const path = `${userId}/${Date.now()}.jpg`;
  const bucket = supabase.storage.from('requisitions');
  const body = await (await fetch(photoUri)).arrayBuffer();
  const upload = await bucket.upload(path, body, { contentType: 'image/jpeg' });
  if (upload.error) throw upload.error;
  const { error } = await supabase
    .from('blood_requests')
    .insert({ ...request, requisition_path: path });
  if (error) {
    bucket.remove([path]);
    throw error;
  }
}

export async function requisitionUrl(path: string) {
  const { data, error } = await supabase.storage
    .from('requisitions')
    .createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}

// "today by 6:00 PM", "tomorrow by 9:00 AM", or "Sat, 4 Jan by 10:00 AM".
export function neededByLabel(iso: string, t: TFunction, language: string) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' });
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86_400_000);
  const day =
    days === 0
      ? t('requests.today')
      : days === 1
        ? t('requests.tomorrow')
        : date.toLocaleDateString(language, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          });
  return t('requests.neededBy', { day, time });
}

export const isToday = (iso: string) =>
  new Date(iso).toDateString() === new Date().toDateString();
