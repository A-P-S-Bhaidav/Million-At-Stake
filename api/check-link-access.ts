/**
 * GET /api/check-link-access?url=<encoded-url>
 *
 * Fetches a pitch deck link anonymously (no cookies / no Google session) to
 * confirm that reviewers will actually be able to open it.
 *
 * - Public Google Drive / Docs / Slides file  -> 200            -> "public"
 * - Restricted (private) Google file          -> 302 to sign-in -> "private"
 * - Deleted / mistyped Google file            -> 404            -> "not_found"
 *
 * Runs as a Vercel Serverless Function in production and is mounted as Vite
 * dev-server middleware locally (see vite.config.ts).
 */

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

const LOGIN_HOST_PATTERNS = [
  /(^|\.)accounts\.google\.com$/i,
  /(^|\.)login\.microsoftonline\.com$/i,
  /(^|\.)login\.live\.com$/i,
];

const LOGIN_PATH_PATTERNS = [/\/login\b/i, /\/signin\b/i, /\/ServiceLogin\b/i];

function isGoogleHost(host: string): boolean {
  return /(^|\.)(drive|docs)\.google\.com$/i.test(host);
}

function looksLikeLoginPage(target: URL): boolean {
  if (LOGIN_HOST_PATTERNS.some((re) => re.test(target.hostname))) return true;
  if (/(^|\.)dropbox\.com$/i.test(target.hostname)) {
    return LOGIN_PATH_PATTERNS.some((re) => re.test(target.pathname));
  }
  return false;
}

export async function checkLinkAccess(rawUrl: string): Promise<LinkAccessResult> {
  let current: URL;
  try {
    current = new URL(rawUrl.trim());
  } catch {
    return { status: 'invalid', provider: 'other' };
  }

  if (current.protocol !== 'https:' && current.protocol !== 'http:') {
    return { status: 'invalid', provider: 'other' };
  }

  const provider: LinkAccessResult['provider'] = isGoogleHost(current.hostname)
    ? 'google'
    : 'other';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    // Follow redirects manually so a bounce to a sign-in page can be detected.
    for (let hop = 0; hop < 6; hop++) {
      if (looksLikeLoginPage(current)) {
        return { status: 'private', provider };
      }

      const response = await fetch(current.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });

      // Release the body; only status and headers matter here.
      void response.body?.cancel().catch(() => undefined);

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) return { status: 'unknown', provider };
        current = new URL(location, current);
        continue;
      }

      if (response.status === 401 || response.status === 403) {
        return { status: 'private', provider };
      }
      if (response.status === 404 || response.status === 410) {
        return { status: 'not_found', provider };
      }
      if (response.status >= 200 && response.status < 300) {
        return { status: 'public', provider };
      }
      return { status: 'unknown', provider };
    }
    return { status: 'unknown', provider };
  } catch {
    return { status: 'unknown', provider };
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: Request): Promise<Response> {
  const target = new URL(request.url).searchParams.get('url') ?? '';
  const result = await checkLinkAccess(target);
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
