export function resolveSiteOrigin(headers: Headers | Record<string, string | string[] | undefined>, fallbackUrl?: string): string {
  const getHeader = (name: string): string => {
    if (headers instanceof Headers) {
      return headers.get(name) ?? '';
    }
    const raw = headers[name] ?? headers[name.toLowerCase()];
    return Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
  };

  const rawHost =
    getHeader('x-forwarded-host') ||
    getHeader('host') ||
    (fallbackUrl ? new URL(fallbackUrl).host : '');

  const host = rawHost.split(',')[0].trim();
  if (!host) {
    return 'https://ecell-iitkgp.co.in';
  }

  const isLocal =
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('192.168.');
  const rawProto = getHeader('x-forwarded-proto').split(',')[0].trim();
  const proto = rawProto || (isLocal ? 'http' : 'https');

  return `${proto}://${host}`;
}

export function buildRobotsTxt(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function GET(request: Request): Response {
  const origin = resolveSiteOrigin(request.headers, request.url);
  return new Response(buildRobotsTxt(origin), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
