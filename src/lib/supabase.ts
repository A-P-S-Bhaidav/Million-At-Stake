import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured =
  Boolean(rawUrl) &&
  Boolean(rawAnonKey) &&
  !rawUrl.includes('YOUR_PROJECT_ID') &&
  !rawAnonKey.includes('YOUR_SUPABASE_ANON_PUBLIC_KEY') &&
  rawUrl.startsWith('http');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export const PITCH_DECK_BUCKET = 'pitch-decks';
export const REGISTRATIONS_TABLE = 'mas_registrations';
