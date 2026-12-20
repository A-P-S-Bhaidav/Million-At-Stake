import { resolveSiteOrigin } from './robots.ts';

const FEATURED_SITEMAP_IMAGES: Array<{
  path: string;
  title: string;
  caption: string;
}> = [
  {
    path: '/og-cover.jpg',
    title: 'Million At Stake (MAS) — Entrepreneurship Cell, IIT Kharagpur',
    caption:
      'Million At Stake (10th Edition) at Global Entrepreneurship Summit 2027, IIT Kharagpur.',
  },
  {
    path: '/photos/01-million-at-stake-group-portrait.jpg',
    title: 'Million At Stake On-the-Spot Funding Commitment at IIT Kharagpur',
    caption:
      'Founders and venture panelists with a Million At Stake ceremonial investment cheque at GES IIT Kharagpur.',
  },
  {
    path: '/photos/11-pitch-to-the-panel.jpg',
    title: 'Live Startup Pitching before Venture Capital & Angel Panelists',
    caption:
      'Startup founder pitching live to institutional VC and angel investors during Million At Stake at IIT Kharagpur.',
  },
  {
    path: '/photos/02-product-pitch-and-discussion.jpg',
    title: 'Million At Stake Product Demo and Due-Diligence Q&A',
    caption:
      'Founders demonstrating product traction before the Million At Stake jury panel at GES.',
  },
  {
    path: '/photos/14-wide-view-of-a-presentation.jpg',
    title: 'Million At Stake Boardroom Investment Arena at GES IIT Kharagpur',
    caption:
      'Boardroom pitching session hosted by Entrepreneurship Cell, IIT Kharagpur.',
  },
  {
    path: '/photos/16-roundtable-discussion.jpg',
    title: 'Venture Capital & Angel Investor Deliberation at Million At Stake',
    caption:
      'Investor jury deliberating on-the-spot startup funding commitments at IIT Kharagpur.',
  },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(origin: string): string {
  const lastmod = new Date().toISOString().split('T')[0];

  const imageEntries = FEATURED_SITEMAP_IMAGES.map(
    (img) => `    <image:image>
      <image:loc>${escapeXml(`${origin}${img.path}`)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
      <image:caption>${escapeXml(img.caption)}</image:caption>
    </image:image>`
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
  <url>
    <loc>${escapeXml(`${origin}/`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
${imageEntries}
  </url>
</urlset>
`;
}

export function GET(request: Request): Response {
  const origin = resolveSiteOrigin(request.headers, request.url);
  return new Response(buildSitemapXml(origin), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
