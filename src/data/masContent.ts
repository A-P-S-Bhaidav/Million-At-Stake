export interface MasPillar {
  id: string;
  tag: string;
  title: string;
  description: string;
}

export interface MasTimelineMilestone {
  id: number;
  code: string;
  date: string;
  title: string;
  subtitle: string;
  description: string;
  statusTag: string;
}

export interface MasInvestor {
  id: string;
  name: string;
  role: string;
  organization: string;
  badge: string;
}

export interface MasFundedStartup {
  id: string;
  cohort: "MAS'23" | "MAS'24" | "MAS'25";
  name: string;
  sectorTag: string;
  amountDisplay: string;
  amountLakhs: number;
}

export interface MasCoordinator {
  id: string;
  name: string;
  designation: string;
  department: string;
}

export interface MasPhotoItem {
  id: number;
  src: string;
  category: 'Awards' | 'Live Pitches' | 'Investor Panel' | 'Recognition' | 'Showcase';
  title: string;
  alt: string;
  orientation: 'landscape' | 'portrait' | 'wide';
  featured?: boolean;
}

export const MAS_OVERVIEW = {
  editionBadge: '10TH LANDMARK EDITION · GES 2027',
  headline: 'India’s Premier Campus Investment Arena at IIT Kharagpur',
  leadParagraph:
    'Million At Stake (MAS) is the flagship "Shark Tank"–style live pitching and capital-commitment arena hosted at IIT Kharagpur during the Global Entrepreneurship Summit. Entering its landmark 10th edition at GES 2027, MAS convenes high-conviction founders from across India on campus to pitch directly before an elite jury of active venture capitalists, institutional fund directors, and angel investors.',
  secondaryParagraph:
    'Inside a high-stakes boardroom format, seasoned investors pressure-test business models, challenge unit economics with sharp due-diligence questioning, and extend instant, on-the-spot funding commitments to propel breakout startups into their next stage of scale.',
  stats: [
    { label: 'Landmark Edition', value: '10th', sub: 'Global Entrepreneurship Summit 2027' },
    { label: 'Recent Cohort Commitments', value: '₹4.07 Cr+', sub: "Across MAS'23, MAS'24 & MAS'25" },
    { label: 'Format', value: 'On-Spot', sub: 'Live Boardroom Capital Commitments' },
  ],
  leadPhotos: [
    {
      src: '/photos/01-million-at-stake-group-portrait.jpg',
      caption: 'On-the-Spot Million At Stake Ceremonial Cheque Commitment at IIT Kharagpur',
      alt: 'Participants and investors pose together with a Million at Stake ceremonial cheque.',
    },
    {
      src: '/photos/11-pitch-to-the-panel.jpg',
      caption: 'Founders Pitching Live to the Venture & Angel Jury Panel',
      alt: 'A standing founder presents to investors seated along the conference boardroom table.',
    },
  ],
};

export const MAS_PILLARS: MasPillar[] = [
  {
    id: 'live-pitch',
    tag: '01 · LIVE PITCH ARENA',
    title: 'High-Stakes Boardroom Pitching',
    description:
      'Present your venture face-to-face before decision-making venture capitalists, fund directors, and active angel investors.',
  },
  {
    id: 'on-spot-capital',
    tag: '02 · INSTANT CAPITAL',
    title: 'On-the-Spot Funding Commitments',
    description:
      'Secure real-time investment offers and immediate capital backing right inside the finale room to accelerate product and market growth.',
  },
  {
    id: 'investor-feedback',
    tag: '03 · STRATEGIC EVALUATION',
    title: 'Direct Investor Due-Diligence & Mentorship',
    description:
      'Gain candid, actionable evaluation and strategic guidance from top-tier leaders shaping India’s startup and venture ecosystem.',
  },
  {
    id: 'national-spotlight',
    tag: '04 · NATIONAL CREDIBILITY',
    title: 'National Visibility at GES 2027',
    description:
      'Command nationwide ecosystem recognition, media visibility, and institutional credibility on IIT Kharagpur’s flagship summit stage.',
  },
];

export const MAS_TIMELINE_MILESTONES: MasTimelineMilestone[] = [
  {
    id: 1,
    code: '01',
    date: '10th January',
    title: 'Startup Registration Deadline',
    subtitle: 'Application & Pitch Deck Submission',
    description:
      'Final window for early-stage and growth founders across India to submit venture metrics, startup summaries, and pitch decks for shortlisting.',
    statusTag: 'PHASE 01 · CLOSING 10 JAN',
  },
  {
    id: 2,
    code: '02',
    date: '23rd January',
    title: 'Online Investor Session',
    subtitle: 'Virtual Screening & Investor Interaction',
    description:
      'Shortlisted founders engage in an intensive virtual investor briefing, pitch refinement round, and preliminary portfolio evaluation.',
    statusTag: 'PHASE 02 · VIRTUAL ROUND',
  },
  {
    id: 3,
    code: '03',
    date: '31st January',
    title: 'MAS Final Round',
    subtitle: 'On-Campus Live Finale at IIT Kharagpur',
    description:
      'Finalist startups travel to IIT Kharagpur during GES 2027 to pitch live before the full investor panel for instant, on-the-spot funding commitments.',
    statusTag: 'PHASE 03 · GRAND FINALE',
  },
];

export const MAS_PREVIOUS_INVESTORS: MasInvestor[] = [
  {
    id: 'madhuri-ivycap',
    name: 'Ms. Madhuri',
    role: 'Director, Investment & Legal',
    organization: 'IvyCap Ventures',
    badge: 'Venture Capital',
  },
  {
    id: 'amit-jain',
    name: 'Mr. Amit Jain',
    role: 'Chief Executive Officer',
    organization: 'Ashika Group',
    badge: 'Institutional Leader',
  },
  {
    id: 'rishab-raj',
    name: 'Mr. Rishab Raj',
    role: 'Investment Panelist',
    organization: 'Unicorn India Ventures',
    badge: 'Venture Capital',
  },
  {
    id: 'kishore-shah',
    name: 'Mr. Kishore Shah',
    role: 'CEO — SPOCHUB',
    organization: 'ESDS Software Solution Ltd.',
    badge: 'Enterprise & Cloud',
  },
  {
    id: 'deepak-daftari',
    name: 'Mr. Deepak Daftari',
    role: 'Angel Investor',
    organization: 'Angikul',
    badge: 'Angel Syndicate',
  },
  {
    id: 'vivek-bajoria',
    name: 'Mr. Vivek Bajoria',
    role: 'Investor',
    organization: 'Private Investment Portfolio',
    badge: 'Strategic Investor',
  },
  {
    id: 'arijit-kar',
    name: 'Mr. Arijit Kar',
    role: 'Angel Investor',
    organization: 'Early-Stage Venture Backer',
    badge: 'Angel Investor',
  },
  {
    id: 'kaushik-guha-thakurta',
    name: 'Mr. Kaushik Guha Thakurta',
    role: 'Angel Investor',
    organization: 'Startup Ecosystem Backer',
    badge: 'Angel Investor',
  },
];

export const MAS_FUNDED_STARTUPS: MasFundedStartup[] = [
  // MAS '25 (152 Lakhs INR)
  {
    id: 'navigo-techlabs',
    cohort: "MAS'25",
    name: 'Navigo Techlabs Pvt. Ltd.',
    sectorTag: 'Deep Tech & Mobility',
    amountDisplay: '₹55 Lakhs INR',
    amountLakhs: 55,
  },
  {
    id: 'tharam-thiram',
    cohort: "MAS'25",
    name: 'Tharam Thiram Green Energy Pvt. Ltd.',
    sectorTag: 'Clean Energy & Sustainability',
    amountDisplay: '₹45 Lakhs INR',
    amountLakhs: 45,
  },
  {
    id: 'sitemaster',
    cohort: "MAS'25",
    name: 'Sitemaster',
    sectorTag: 'B2B & Construction SaaS',
    amountDisplay: '₹37 Lakhs INR',
    amountLakhs: 37,
  },
  {
    id: 'scontinent',
    cohort: "MAS'25",
    name: 'Scontinent Technologies Pvt. Ltd.',
    sectorTag: 'Enterprise Software',
    amountDisplay: '₹15 Lakhs INR',
    amountLakhs: 15,
  },
  // MAS '24 (150 Lakhs INR)
  {
    id: 'biogreen-projects',
    cohort: "MAS'24",
    name: 'Biogreen Projects Pvt. Ltd.',
    sectorTag: 'Bio Tech & Green Innovation',
    amountDisplay: '₹40 Lakhs INR',
    amountLakhs: 40,
  },
  {
    id: 'schooglink',
    cohort: "MAS'24",
    name: 'Schooglink Pvt. Ltd.',
    sectorTag: 'Edu Tech Platform',
    amountDisplay: '₹40 Lakhs INR',
    amountLakhs: 40,
  },
  {
    id: 'evoride-motors',
    cohort: "MAS'24",
    name: 'Evoride Motors Pvt. Ltd.',
    sectorTag: 'EV & Clean Mobility',
    amountDisplay: '₹40 Lakhs INR',
    amountLakhs: 40,
  },
  {
    id: 'waterdrop',
    cohort: "MAS'24",
    name: 'Waterdrop Water Delivery App',
    sectorTag: 'Consumer Commerce & Logistics',
    amountDisplay: '₹30 Lakhs INR',
    amountLakhs: 30,
  },
  // MAS '23 (105 Lakhs INR)
  {
    id: 'atreya-innovation',
    cohort: "MAS'23",
    name: 'Atreya Innovation',
    sectorTag: 'Health Tech & MedTech',
    amountDisplay: '₹40 + 25 Lakhs INR',
    amountLakhs: 65,
  },
  {
    id: 'genexis-biotech',
    cohort: "MAS'23",
    name: 'Genexis Biotech',
    sectorTag: 'Bio Tech & Life Sciences',
    amountDisplay: '₹40 Lakhs INR',
    amountLakhs: 40,
  },
];

export const MAS_COORDINATORS: MasCoordinator[] = [
  {
    id: 'rajveer',
    name: 'Rajveer',
    designation: 'MAS Core Coordinator',
    department: 'Entrepreneurship Cell, IIT Kharagpur',
  },
  {
    id: 'palak',
    name: 'Palak',
    designation: 'MAS Core Coordinator',
    department: 'Entrepreneurship Cell, IIT Kharagpur',
  },
  {
    id: 'krishna',
    name: 'Krishna',
    designation: 'MAS Core Coordinator',
    department: 'Entrepreneurship Cell, IIT Kharagpur',
  },
  {
    id: 'ritesh',
    name: 'Ritesh',
    designation: 'MAS Core Coordinator',
    department: 'Entrepreneurship Cell, IIT Kharagpur',
  },
];

export const MAS_GALLERY_PHOTOS: MasPhotoItem[] = [
  {
    id: 1,
    src: '/photos/01-million-at-stake-group-portrait.jpg',
    category: 'Awards',
    title: 'Ceremonial Investment Commitment',
    alt: 'Participants pose together with a Million at Stake ceremonial cheque.',
    orientation: 'landscape',
    featured: true,
  },
  {
    id: 2,
    src: '/photos/02-product-pitch-and-discussion.jpg',
    category: 'Live Pitches',
    title: 'Live App Demo & Investor Q&A',
    alt: 'Two presenters stand by a projected app demo as an attendee gestures from the conference table.',
    orientation: 'landscape',
    featured: true,
  },
  {
    id: 3,
    src: '/photos/03-summit-presentation.jpg',
    category: 'Live Pitches',
    title: 'GES Keynote & Pitch Briefing',
    alt: 'A speaker addresses participants at a conference table between Global Entrepreneurship Summit banners.',
    orientation: 'landscape',
    featured: true,
  },
  {
    id: 4,
    src: '/photos/04-million-at-stake-cheque-presentation.jpg',
    category: 'Awards',
    title: 'On-Spot Funding Handover',
    alt: 'Five participants pose with a ceremonial cheque in front of a summit banner.',
    orientation: 'landscape',
  },
  {
    id: 5,
    src: '/photos/05-million-at-stake-team-portrait.jpg',
    category: 'Awards',
    title: 'Winning Venture Cohort',
    alt: 'Six participants hold a Million at Stake cheque beside the conference table.',
    orientation: 'landscape',
  },
  {
    id: 6,
    src: '/photos/06-million-at-stake-cheque-portrait.jpg',
    category: 'Awards',
    title: 'Backed Founders Celebration',
    alt: 'Five participants display a Million at Stake cheque near the venue windows.',
    orientation: 'landscape',
  },
  {
    id: 7,
    src: '/photos/07-summit-plaque-handover.jpg',
    category: 'Recognition',
    title: 'Jury Felicitation & Plaque Handover',
    alt: 'Three attendees pose during the handover of a Global Entrepreneurship Summit plaque.',
    orientation: 'landscape',
  },
  {
    id: 8,
    src: '/photos/08-plaque-presentation-by-banner.jpg',
    category: 'Recognition',
    title: 'GES Investor Recognition',
    alt: 'Two attendees hold up an event plaque beside a summit banner and a screen showing an aurora.',
    orientation: 'landscape',
  },
  {
    id: 9,
    src: '/photos/09-plaque-presentation-by-windows.jpg',
    category: 'Recognition',
    title: 'Distinguished Panelist Honour',
    alt: 'Two attendees display a summit plaque next to windows lined with sponsor posters.',
    orientation: 'landscape',
  },
  {
    id: 10,
    src: '/photos/10-bouquet-presentation.jpg',
    category: 'Recognition',
    title: 'Welcoming Ecosystem Leaders',
    alt: 'Two attendees pose with a bouquet in the meeting room.',
    orientation: 'portrait',
  },
  {
    id: 11,
    src: '/photos/11-pitch-to-the-panel.jpg',
    category: 'Live Pitches',
    title: 'Facing the Shark Panel',
    alt: 'A standing presenter speaks to attendees seated along the conference table.',
    orientation: 'wide',
  },
  {
    id: 12,
    src: '/photos/12-speaker-with-product-slide.jpg',
    category: 'Live Pitches',
    title: 'Product Architecture Breakdown',
    alt: 'A presenter gestures beside a product slide as attendees watch.',
    orientation: 'portrait',
  },
  {
    id: 13,
    src: '/photos/13-speaker-by-the-whiteboard.jpg',
    category: 'Live Pitches',
    title: 'Unit Economics & Go-To-Market Pitch',
    alt: 'A presenter in a navy vest speaks beside a whiteboard.',
    orientation: 'portrait',
  },
  {
    id: 14,
    src: '/photos/14-wide-view-of-a-presentation.jpg',
    category: 'Live Pitches',
    title: 'Full Boardroom Pitch Arena',
    alt: 'Participants sit around a table as two presenters stand near a screen and summit banners.',
    orientation: 'wide',
  },
  {
    id: 15,
    src: '/photos/15-startup-pitch-in-progress.jpg',
    category: 'Live Pitches',
    title: 'Traction & Growth Defence',
    alt: 'A presenter stands beside a slide as attendees look on from both sides of the room.',
    orientation: 'landscape',
  },
  {
    id: 16,
    src: '/photos/16-roundtable-discussion.jpg',
    category: 'Investor Panel',
    title: 'Investor Deal Deliberation',
    alt: 'Attendees talk across a long conference table lined with summit materials.',
    orientation: 'landscape',
  },
  {
    id: 17,
    src: '/photos/17-panel-listening.jpg',
    category: 'Investor Panel',
    title: 'Deep Due-Diligence Review',
    alt: 'Three seated panelists look toward a standing presenter beside a laptop.',
    orientation: 'landscape',
  },
  {
    id: 18,
    src: '/photos/18-panelist-giving-feedback.jpg',
    category: 'Investor Panel',
    title: 'Candid VC Strategic Feedback',
    alt: 'A seated panelist gestures while speaking beside a summit poster.',
    orientation: 'portrait',
  },
  {
    id: 19,
    src: '/photos/19-small-group-discussion.jpg',
    category: 'Investor Panel',
    title: 'Post-Pitch Term Sheet Huddle',
    alt: 'Attendees gather around a seated participant beside a summit banner.',
    orientation: 'landscape',
  },
  {
    id: 20,
    src: '/photos/20-preparing-a-ceremonial-cheque.jpg',
    category: 'Awards',
    title: 'Signing the On-Spot Cheque',
    alt: 'Participants fill in a Million at Stake ceremonial cheque at the conference table.',
    orientation: 'portrait',
  },
  {
    id: 21,
    src: '/photos/21-summit-plaques.jpg',
    category: 'Recognition',
    title: 'Global Entrepreneurship Summit Plaques',
    alt: 'Global Entrepreneurship Summit plaques stand on a windowsill.',
    orientation: 'landscape',
  },
  {
    id: 22,
    src: '/photos/22-hands-on-demonstration.jpg',
    category: 'Showcase',
    title: 'Hardware Prototype Walkthrough',
    alt: 'Attendees gather around a participant showing a handheld device.',
    orientation: 'portrait',
  },
  {
    id: 23,
    src: '/photos/23-showcase-conversation.jpg',
    category: 'Showcase',
    title: '1-on-1 Investor Networking',
    alt: 'A suited attendee speaks with participants wearing badges in the showcase area.',
    orientation: 'portrait',
  },
  {
    id: 24,
    src: '/photos/24-laptop-demonstration.jpg',
    category: 'Showcase',
    title: 'Live Product Deep-Dive',
    alt: 'A small group discusses a demonstration around an open laptop.',
    orientation: 'portrait',
  },
];
