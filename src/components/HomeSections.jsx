import React from 'react';
import MasDynamicScene from './MasDynamicScene.jsx';

export const HOME_SECTIONS = [
  { id: 'hero', number: '01', label: 'Hero', title: 'Million At Stake' },
  { id: 'what-is-mas', number: '02', label: 'What is MAS', title: 'What is MAS' },
  { id: 'mas-timeline', number: '03', label: 'MAS Timeline', title: 'MAS Timeline' },
  { id: 'register', number: '04', label: 'Register', title: 'Register' },
  {
    id: 'previous-investors-startups',
    number: '05',
    label: 'Investors & Startups',
    title: 'Previous investors and startups',
  },
  {
    id: 'notable-past-funds',
    number: '06',
    label: 'Past Funds',
    title: 'Notable past funds',
  },
  { id: 'contact-info', number: '07', label: 'Contact', title: 'Contact info' },
];

function PlaceholderSlot({ label = 'Placeholder', className = '', showBars = true }) {
  return (
    <div className={`mas-placeholder-card ${className}`}>
      <div className="mas-placeholder-card__header">
        <span className="mas-placeholder-dot" />
        <span className="mas-placeholder-tag">{label}</span>
      </div>
      {showBars && (
        <div className="mas-placeholder-bars" aria-hidden="true">
          <span className="mas-bar mas-bar--lg" />
          <span className="mas-bar mas-bar--md" />
          <span className="mas-bar mas-bar--sm" />
        </div>
      )}
    </div>
  );
}

function SectionHeader({ number, title }) {
  return (
    <header className="mas-section-header">
      <div className="mas-section-index">
        <span className="mas-section-index__num">{number}</span>
        <span className="mas-section-index__rule" />
      </div>
      <h2 className="mas-section-title">{title}</h2>
    </header>
  );
}

export function renderHomeSectionContent({
  section,
  metrics,
  isHeroActive,
  ambientPaused,
}) {
  switch (section.id) {
    case 'hero':
      return (
        <div className="mas-hero-section-wrap">
          <MasDynamicScene
            mode="hero"
            metrics={metrics}
            paused={ambientPaused}
            active={isHeroActive}
          />
        </div>
      );

    case 'what-is-mas':
      return (
        <div className="mas-section-inner mas-layout--what-is-mas">
          <SectionHeader number={section.number} title={section.title} />
          <div className="mas-what-grid">
            <PlaceholderSlot
              label="Primary Content Placeholder"
              className="mas-what-grid__primary"
            />
            <div className="mas-what-grid__side">
              <PlaceholderSlot label="Placeholder 01" />
              <PlaceholderSlot label="Placeholder 02" />
            </div>
          </div>
        </div>
      );

    case 'mas-timeline':
      return (
        <div className="mas-section-inner mas-layout--timeline">
          <SectionHeader number={section.number} title={section.title} />
          <div className="mas-timeline-structure">
            <div className="mas-timeline-spine" aria-hidden="true" />
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="mas-timeline-node">
                <div className="mas-timeline-marker">
                  <span>0{step}</span>
                </div>
                <PlaceholderSlot
                  label={`Timeline Placeholder 0${step}`}
                  className="mas-timeline-card"
                />
              </div>
            ))}
          </div>
        </div>
      );

    case 'register':
      return (
        <div className="mas-section-inner mas-layout--register">
          <SectionHeader number={section.number} title={section.title} />
          <div className="mas-register-structure">
            <PlaceholderSlot
              label="Registration Info Placeholder"
              className="mas-register-structure__aside"
            />
            <div className="mas-register-form-placeholder">
              <div className="mas-register-fields-grid">
                <PlaceholderSlot label="Input Placeholder 01" showBars={false} />
                <PlaceholderSlot label="Input Placeholder 02" showBars={false} />
                <PlaceholderSlot label="Input Placeholder 03" showBars={false} />
                <PlaceholderSlot label="Input Placeholder 04" showBars={false} />
              </div>
              <div className="mas-register-submit-slot">
                <span>Action Placeholder</span>
              </div>
            </div>
          </div>
        </div>
      );

    case 'previous-investors-startups':
      return (
        <div className="mas-section-inner mas-layout--investors-startups">
          <SectionHeader number={section.number} title={section.title} />
          <div className="mas-dual-showcase">
            <div className="mas-showcase-group">
              <div className="mas-showcase-group__label">Investors Placeholder</div>
              <div className="mas-showcase-cards">
                {[1, 2, 3, 4].map((idx) => (
                  <PlaceholderSlot
                    key={`inv-${idx}`}
                    label={`Investor 0${idx}`}
                    showBars={metrics.tier !== 'mobile'}
                  />
                ))}
              </div>
            </div>
            <div className="mas-showcase-group">
              <div className="mas-showcase-group__label">Startups Placeholder</div>
              <div className="mas-showcase-cards">
                {[1, 2, 3, 4].map((idx) => (
                  <PlaceholderSlot
                    key={`stp-${idx}`}
                    label={`Startup 0${idx}`}
                    showBars={metrics.tier !== 'mobile'}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      );

    case 'notable-past-funds':
      return (
        <div className="mas-section-inner mas-layout--past-funds">
          <SectionHeader number={section.number} title={section.title} />
          <div className="mas-funds-grid">
            {[1, 2, 3].map((idx) => (
              <PlaceholderSlot
                key={`fund-${idx}`}
                label={`Fund Placeholder 0${idx}`}
                className={`mas-fund-pillar mas-fund-pillar--${idx}`}
              />
            ))}
          </div>
        </div>
      );

    case 'contact-info':
      return (
        <div className="mas-section-inner mas-layout--contact">
          <SectionHeader number={section.number} title={section.title} />
          <div className="mas-contact-structure">
            <div className="mas-contact-grid">
              <PlaceholderSlot label="Contact Placeholder 01" />
              <PlaceholderSlot label="Contact Placeholder 02" />
              <PlaceholderSlot label="Contact Placeholder 03" />
            </div>
            <div className="mas-contact-footer-bar">
              <span>Footer Placeholder</span>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}
