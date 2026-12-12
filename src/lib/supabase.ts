import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseProjectUrl(input: string): string {
  return input
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

const rawUrl = normalizeSupabaseProjectUrl(
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
);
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
