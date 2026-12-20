const PUBLIC_TITLE =
  'Million At Stake (MAS) — Entrepreneurship Cell, IIT Kharagpur | GES 2027 Startup Pitching';
const ADMIN_TITLE = 'Admin — Million At Stake | E-Cell IIT Kharagpur';

function upsertMeta(
  attr: 'name' | 'property',
  key: string,
  content: string
): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function syncSeoHead(isAdminRoute: boolean): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const origin = window.location.origin;
  const canonicalHome = `${origin}/`;
  const absoluteOgImage = `${origin}/og-cover.jpg`;

  if (isAdminRoute) {
    document.title = ADMIN_TITLE;
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('name', 'googlebot', 'noindex, nofollow');
    upsertLink('canonical', `${origin}/admin`);
    return;
  }

  document.title = PUBLIC_TITLE;
  upsertMeta(
    'name',
    'robots',
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
  upsertMeta(
    'name',
    'googlebot',
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
  upsertLink('canonical', canonicalHome);
  upsertMeta('property', 'og:url', canonicalHome);
  upsertMeta('property', 'og:image', absoluteOgImage);
  upsertMeta('name', 'twitter:image', absoluteOgImage);
}
