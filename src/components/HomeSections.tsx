import React from 'react';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import Mas3DScene from './Mas3DScene.tsx';
import WhatIsMasSection from './WhatIsMasSection.tsx';
import SharkTimelineSection from './SharkTimelineSection.tsx';
import RegistrationSection from './RegistrationSection.tsx';
import GallerySection from './GallerySection.tsx';
import InvestorsStartupsSection from './InvestorsStartupsSection.tsx';
import ContactSection from './ContactSection.tsx';

export interface HomeSectionDef {
  id: string;
  number: string;
  label: string;
  title: string;
  showInNavbar: boolean;
}

// Section sequence:
// 0: Hero (accessible via MAS Logo in Navbar)
// 1: What is MAS
// 2: MAS Timeline (Shark-driven interactive timeline)
// 3: Register (Form Type Gateway + 10-field Supabase form)
// 4: Gallery (24 curated GES photographs + kinetic streams + lightbox)
// 5: Previous investors and startups
// 6: Contact info (+ Admin Portal entry)
export const HOME_SECTIONS: HomeSectionDef[] = [
  {
    id: 'hero',
    number: '00',
    label: 'Hero',
    title: 'Million At Stake',
    showInNavbar: false,
  },
  {
    id: 'what-is-mas',
    number: '01',
    label: 'What is MAS',
    title: 'What is MAS',
    showInNavbar: true,
  },
  {
    id: 'mas-timeline',
    number: '02',
    label: 'MAS Timeline',
    title: 'MAS Timeline',
    showInNavbar: true,
  },
  {
    id: 'register',
    number: '03',
    label: 'Register',
    title: 'Startup Registration',
    showInNavbar: true,
  },
  {
    id: 'gallery',
    number: '04',
    label: 'Gallery',
    title: 'Gallery',
    showInNavbar: true,
  },
  {
    id: 'previous-investors-startups',
    number: '05',
    label: 'Investors & Startups',
    title: 'Previous Investors & Startups',
    showInNavbar: true,
  },
  {
    id: 'contact-info',
    number: '06',
    label: 'Contact',
    title: 'Contact & Summit Desk',
    showInNavbar: true,
  },
];

export function renderHomeSectionContent({
  section,
  metrics,
  isHeroActive,
  isSectionActive,
  ambientPaused,
  onNavigateToSection,
  onOpenAdmin,
}: {
  section: HomeSectionDef;
  metrics: ViewportMetrics;
  isHeroActive: boolean;
  isSectionActive: boolean;
  ambientPaused: boolean;
  onNavigateToSection: (index: number) => void;
  onOpenAdmin?: () => void;
}) {
  switch (section.id) {
    case 'hero':
      return (
        <div className="h-full w-full">
          <Mas3DScene
            mode="hero"
            metrics={metrics}
            active={isHeroActive}
            paused={ambientPaused}
          />
        </div>
      );

    case 'what-is-mas':
      return (
        <WhatIsMasSection
          onNavigateToRegister={() => onNavigateToSection(3)}
        />
      );

    case 'mas-timeline':
      return (
        <SharkTimelineSection
          metrics={metrics}
          paused={ambientPaused || !isSectionActive}
        />
      );

    case 'register':
      return <RegistrationSection />;

    case 'gallery':
      return (
        <GallerySection
          metrics={metrics}
          paused={ambientPaused || !isSectionActive}
        />
      );

    case 'previous-investors-startups':
      return <InvestorsStartupsSection />;

    case 'contact-info':
      return (
        <ContactSection
          onNavigateToRegister={() => onNavigateToSection(3)}
          onOpenAdmin={onOpenAdmin}
        />
      );

    default:
      return null;
  }
}
