import React from 'react';
import {
  MAS_OVERVIEW,
  MAS_PILLARS,
  MAS_TIMELINE_MILESTONES,
  MAS_PREVIOUS_INVESTORS,
  MAS_FUNDED_STARTUPS,
  MAS_COORDINATORS,
} from '../data/masContent.ts';
import { STARTUP_CATEGORIES } from '../types/registration.ts';

/**
 * Provides full semantic HTML document structure (<h1>, <h2>, <p>, <ul>, <dl>)
 * to search engine crawlers (Googlebot, Bingbot) and screen readers while the
 * interactive 3D WebGL landing canvas is mounted, with zero GPU/layout cost
 * and 100% factual parity with the visible Home Page sections.
 */
export default function SeoCrawlableContent() {
  return (
    <article className="sr-only" aria-label="Million At Stake — Event Overview">
      <header>
        <h1>
          Million At Stake (MAS) — Entrepreneurship Cell, IIT Kharagpur | Global
          Entrepreneurship Summit 2027
        </h1>
        <p>
          Entrepreneurship Cell, IIT Kharagpur presents Million At Stake — The
          Shark Tank of Kharagpur (10th Edition at GES 2027).
        </p>
      </header>

      <section aria-labelledby="seo-what-is-mas">
        <h2 id="seo-what-is-mas">What is Million At Stake (MAS)?</h2>
        <h3>{MAS_OVERVIEW.headline}</h3>
        <p>{MAS_OVERVIEW.leadParagraph}</p>
        <p>{MAS_OVERVIEW.secondaryParagraph}</p>
        <ul>
          {MAS_PILLARS.map((pillar) => (
            <li key={pillar.id}>
              <strong>{pillar.title}:</strong> {pillar.description}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="seo-mas-timeline">
        <h2 id="seo-mas-timeline">Million At Stake (MAS) 2027 Timeline &amp; Dates</h2>
        <dl>
          {MAS_TIMELINE_MILESTONES.map((ms) => (
            <div key={ms.id}>
              <dt>
                {ms.date} — {ms.title} ({ms.subtitle})
              </dt>
              <dd>{ms.description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="seo-mas-registration">
        <h2 id="seo-mas-registration">Startup Registration for Million At Stake</h2>
        <p>
          Early-stage and growth startups from across India can apply online before
          the 10th January registration deadline across sectors:{' '}
          {STARTUP_CATEGORIES.join(', ')}.
        </p>
      </section>

      <section aria-labelledby="seo-mas-track-record">
        <h2 id="seo-mas-track-record">
          Previous Investors &amp; Funded Startups at Million At Stake
        </h2>
        <h3>Funded Startups Portfolio (₹4.07 Cr+ Committed across MAS ’23 – MAS ’25)</h3>
        <ul>
          {MAS_FUNDED_STARTUPS.map((st) => (
            <li key={st.id}>
              {st.name} ({st.cohort}) — {st.amountDisplay}
            </li>
          ))}
        </ul>
        <h3>Past Venture Capital &amp; Angel Investor Panelists</h3>
        <ul>
          {MAS_PREVIOUS_INVESTORS.map((inv) => (
            <li key={inv.id}>
              {inv.name} — {inv.role}
              {inv.organization ? `, ${inv.organization}` : ''}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="seo-mas-contact">
        <h2 id="seo-mas-contact">
          Contact Million At Stake Coordinators — Entrepreneurship Cell, IIT Kharagpur
        </h2>
        <address>
          Entrepreneurship Cell, Indian Institute of Technology Kharagpur,
          Kharagpur, West Bengal 721302, India. Official Website:{' '}
          <a href="https://ecell-iitkgp.co.in">ecell-iitkgp.co.in</a>
        </address>
        <ul>
          {MAS_COORDINATORS.map((person) => (
            <li key={person.id}>
              {person.name}: {person.email}, {person.phone}
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
