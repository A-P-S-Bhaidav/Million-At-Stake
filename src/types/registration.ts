export const STARTUP_CATEGORIES = [
  'Health Tech & Wellness',
  'Media, Gaming & Social',
  'Agri Tech, Bio Tech & Energy',
  'Commerce & Retail',
  'Fin Tech',
  'SaaS, Deep Tech & IoT',
  'Edu Tech',
  'Web3.0 & Cryptocurrency',
  'B2B',
  'Robotics',
  'Other',
] as const;

export type PredefinedStartupCategory = (typeof STARTUP_CATEGORIES)[number];

export type PitchDeckType = 'drive_link' | 'file_upload';

export type RegistrationSource =
  | 'web_form'
  | 'csv_import'
  | 'xlsx_import'
  | 'google_sheet';

export interface StartupRegistration {
  id: string;
  email: string;
  startup_name: string;
  category: string;
  founding_year: number;
  startup_summary: string;
  competitors: string;
  previous_funding: string;
  website_link: string;
  pitch_deck_type: PitchDeckType;
  pitch_deck_url: string;
  pitch_deck_filename: string;
  based_out_of: string;
  source: RegistrationSource;
  created_at: string;
}

export interface NewStartupRegistrationInput {
  email: string;
  startup_name: string;
  category: string;
  founding_year: number;
  startup_summary: string;
  competitors?: string;
  previous_funding: string;
  website_link?: string;
  pitch_deck_type: PitchDeckType;
  pitch_deck_url: string;
  pitch_deck_filename?: string;
  based_out_of: string;
  source?: RegistrationSource;
}

/**
 * Exact canonical column headers showcased in the Admin Portal database table.
 * Bulk imports (CSV, XLSX, Google Sheets) MUST match these exact 10 columns in order/name.
 */
export const CANONICAL_SHOWCASE_COLUMNS = [
  'Email',
  'Name of the Startup',
  'Category',
  'Founding Year',
  'Startup Summary',
  'Competitor Startups',
  'Previous Funding',
  'Startup Website Link',
  'Pitch Deck',
  'Based Out Of',
] as const;

export type ShowcaseColumnHeader = (typeof CANONICAL_SHOWCASE_COLUMNS)[number];
