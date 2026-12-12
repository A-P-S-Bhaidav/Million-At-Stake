import {
  supabase,
  isSupabaseConfigured,
  PITCH_DECK_BUCKET,
  REGISTRATIONS_TABLE,
} from './supabase.ts';
import type {
  StartupRegistration,
  NewStartupRegistrationInput,
} from '../types/registration.ts';

const LOCAL_STORAGE_KEY = 'mas_2027_registrations_v1';
const BROADCAST_CHANNEL_NAME = 'mas_2027_registrations_live';

function readLocalStore(): StartupRegistration[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStore(rows: StartupRegistration[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rows));
  try {
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    bc.postMessage({ type: 'SYNC', timestamp: Date.now() });
    bc.close();
  } catch {
    // BroadcastChannel unavailable in older runtimes
  }
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read pitch deck file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadPitchDeckDocument(
  file: File,
  startupName: string
): Promise<{ url: string; filename: string }> {
  const maxBytes = 25 * 1024 * 1024; // 25 MB
  if (file.size > maxBytes) {
    throw new Error('Pitch deck file must be 25 MB or smaller.');
  }

  const safeStartup = startupName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${safeStartup || 'startup'}/${Date.now()}-${safeName}`;

  if (isSupabaseConfigured && supabase) {
    const { error: uploadErr } = await supabase.storage
      .from(PITCH_DECK_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(`Pitch deck upload failed: ${uploadErr.message}`);
    }

    const { data } = supabase.storage
      .from(PITCH_DECK_BUCKET)
      .getPublicUrl(storagePath);

    return {
      url: data.publicUrl,
      filename: file.name,
    };
  }

  // Local fallback before Supabase .env keys are connected
  if (file.size <= 3.5 * 1024 * 1024) {
    const dataUrl = await fileToDataUrl(file);
    return {
      url: dataUrl,
      filename: file.name,
    };
  }

  const blobUrl = URL.createObjectURL(file);
  return {
    url: blobUrl,
    filename: `${file.name} (Local session preview — connect Supabase Storage for permanent cloud URL)`,
  };
}

export async function listRegistrations(): Promise<StartupRegistration[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from(REGISTRATIONS_TABLE)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch registrations: ${error.message}`);
    }

    return (data ?? []) as StartupRegistration[];
  }

  const localRows = readLocalStore();
  return localRows.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function createRegistration(
  input: NewStartupRegistrationInput
): Promise<StartupRegistration> {
  const payload = {
    email: input.email.trim(),
    startup_name: input.startup_name.trim(),
    category: input.category.trim(),
    founding_year: Number(input.founding_year),
    startup_summary: input.startup_summary.trim(),
    competitors: (input.competitors ?? '').trim(),
    previous_funding: input.previous_funding.trim(),
    website_link: (input.website_link ?? '').trim(),
    pitch_deck_type: input.pitch_deck_type,
    pitch_deck_url: input.pitch_deck_url.trim(),
    pitch_deck_filename: (input.pitch_deck_filename ?? '').trim(),
    based_out_of: input.based_out_of.trim(),
    source: input.source ?? 'web_form',
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from(REGISTRATIONS_TABLE)
      .insert([payload])
      .select()
      .single();

    if (error) {
      throw new Error(`Registration submission failed: ${error.message}`);
    }

    return data as StartupRegistration;
  }

  const record: StartupRegistration = {
    id: makeUuid(),
    ...payload,
    created_at: new Date().toISOString(),
  };

  const existing = readLocalStore();
  writeLocalStore([record, ...existing]);
  return record;
}

export async function bulkCreateRegistrations(
  inputs: NewStartupRegistrationInput[]
): Promise<StartupRegistration[]> {
  if (inputs.length === 0) return [];

  const payloads = inputs.map((input) => ({
    email: input.email.trim(),
    startup_name: input.startup_name.trim(),
    category: input.category.trim(),
    founding_year: Number(input.founding_year),
    startup_summary: input.startup_summary.trim(),
    competitors: (input.competitors ?? '').trim(),
    previous_funding: input.previous_funding.trim(),
    website_link: (input.website_link ?? '').trim(),
    pitch_deck_type: input.pitch_deck_type,
    pitch_deck_url: input.pitch_deck_url.trim(),
    pitch_deck_filename: (input.pitch_deck_filename ?? '').trim(),
    based_out_of: input.based_out_of.trim(),
    source: input.source ?? 'csv_import',
  }));

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from(REGISTRATIONS_TABLE)
      .insert(payloads)
      .select();

    if (error) {
      throw new Error(`Bulk database insert failed: ${error.message}`);
    }

    return (data ?? []) as StartupRegistration[];
  }

  const now = Date.now();
  const newRecords: StartupRegistration[] = payloads.map((p, idx) => ({
    id: makeUuid(),
    ...p,
    created_at: new Date(now + idx).toISOString(),
  }));

  const existing = readLocalStore();
  writeLocalStore([...newRecords.reverse(), ...existing]);
  return newRecords;
}

export async function deleteRegistrationById(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from(REGISTRATIONS_TABLE)
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Delete failed: ${error.message}`);
    }
    return;
  }

  const existing = readLocalStore().filter((row) => row.id !== id);
  writeLocalStore(existing);
}

/**
 * Subscribes to LIVE database mutations via Supabase Realtime WebSockets
 * (and BroadcastChannel / storage events when in local preview mode).
 */
export function subscribeToLiveRegistrations(onMutation: () => void): () => void {
  const cleanups: (() => void)[] = [];

  if (isSupabaseConfigured && supabase) {
    const client = supabase;
    const channel = client
      .channel('mas-registrations-admin-live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: REGISTRATIONS_TABLE,
        },
        () => {
          onMutation();
        }
      )
      .subscribe();

    cleanups.push(() => {
      void client.removeChannel(channel);
    });
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_STORAGE_KEY) {
      onMutation();
    }
  };
  window.addEventListener('storage', handleStorage);
  cleanups.push(() => window.removeEventListener('storage', handleStorage));

  try {
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    bc.onmessage = () => onMutation();
    cleanups.push(() => bc.close());
  } catch {
    // Ignore if BroadcastChannel is unsupported
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
