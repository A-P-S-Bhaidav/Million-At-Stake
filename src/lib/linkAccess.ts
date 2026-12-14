export type LinkAccessStatus =
  | 'public'
  | 'private'
  | 'not_found'
  | 'invalid'
  | 'unknown';

export interface LinkAccessResult {
  status: LinkAccessStatus;
  provider: 'google' | 'other';
}

/**
 * Asks the server whether a pitch deck link can be opened by someone who is
 * not signed in to the applicant's account. Never throws: if the check itself
 * fails (offline, endpoint unavailable), it resolves to "unknown" so the
 * applicant is not blocked by our own infrastructure.
 */
export async function verifyPitchDeckLink(url: string): Promise<LinkAccessResult> {
  try {
    const response = await fetch(
      `/api/check-link-access?url=${encodeURIComponent(url)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) return { status: 'unknown', provider: 'other' };
    const data = (await response.json()) as Partial<LinkAccessResult>;
    if (!data.status) return { status: 'unknown', provider: 'other' };
    return {
      status: data.status,
      provider: data.provider === 'google' ? 'google' : 'other',
    };
  } catch {
    return { status: 'unknown', provider: 'other' };
  }
}
