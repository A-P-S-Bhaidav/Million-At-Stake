import React, { useState, useRef } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  FileUp,
  Link2,
  Rocket,
  TrendingUp,
  AlertCircle,
  Loader2,
  Database,
} from 'lucide-react';
import {
  STARTUP_CATEGORIES,
  type PitchDeckType,
  type StartupRegistration,
} from '../types/registration.ts';
import {
  createRegistration,
  uploadPitchDeckDocument,
} from '../lib/registrationsRepo.ts';
import { isSupabaseConfigured } from '../lib/supabase.ts';

type FormTrackId = 'early_seed' | 'growth_scale';

interface FormTrackOption {
  id: FormTrackId;
  badge: string;
  title: string;
  subtitle: string;
  highlights: string[];
  icon: typeof Rocket;
}

const REGISTRATION_FORM_TYPES: FormTrackOption[] = [
  {
    id: 'early_seed',
    badge: 'FORM TYPE 01 · SEED & EARLY STAGE',
    title: 'Early-Stage & Seed Startup Pitch Application',
    subtitle:
      'For MVP, pre-seed, and seed-stage founders seeking angel & early-VC backing at GES 2027.',
    highlights: [
      '10-minute live boardroom pitch + Q&A',
      'On-the-spot angel & seed capital commitments',
      'Deadline: 10th January · Finale: 31st January',
    ],
    icon: Rocket,
  },
  {
    id: 'growth_scale',
    badge: 'FORM TYPE 02 · REVENUE & GROWTH STAGE',
    title: 'Growth & Pre-Series A Venture Pitch Application',
    subtitle:
      'For traction-backed startups scaling revenue and raising institutional venture rounds.',
    highlights: [
      'Direct pitching before VC fund directors & syndicate leads',
      'Institutional due-diligence & syndication access',
      'Deadline: 10th January · Finale: 31st January',
    ],
    icon: TrendingUp,
  },
];

function normalizeOptionalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function RegistrationSection() {
  const [step, setStep] = useState<'gateway' | 'questions' | 'success'>('gateway');
  const [selectedTrack, setSelectedTrack] = useState<FormTrackId>('early_seed');

  // 10 required/optional startup fields
  const [email, setEmail] = useState('');
  const [startupName, setStartupName] = useState('');
  const [category, setCategory] = useState<string>('');
  const [otherCategoryText, setOtherCategoryText] = useState('');
  const [foundingYear, setFoundingYear] = useState('');
  const [startupSummary, setStartupSummary] = useState('');
  const [competitors, setCompetitors] = useState('');
  const [previousFunding, setPreviousFunding] = useState('');
  const [websiteLink, setWebsiteLink] = useState('');
  const [pitchDeckType, setPitchDeckType] = useState<PitchDeckType>('drive_link');
  const [pitchDeckDriveUrl, setPitchDeckDriveUrl] = useState('');
  const [pitchDeckFile, setPitchDeckFile] = useState<File | null>(null);
  const [basedOutOf, setBasedOutOf] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdRecord, setCreatedRecord] = useState<StartupRegistration | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const activeTrackMeta =
    REGISTRATION_FORM_TYPES.find((t) => t.id === selectedTrack) ??
    REGISTRATION_FORM_TYPES[0];

  const validateForm = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!startupName.trim()) {
      nextErrors.startupName = 'Name of the Startup is required.';
    }

    if (!category) {
      nextErrors.category = 'Select the category that best applies to your company.';
    } else if (category === 'Other' && !otherCategoryText.trim()) {
      nextErrors.otherCategoryText = 'Please specify your category in the writing space.';
    }

    const yearNum = Number(foundingYear);
    if (!foundingYear.trim()) {
      nextErrors.foundingYear = 'Founding Year is required.';
    } else if (
      !Number.isInteger(yearNum) ||
      yearNum < 1950 ||
      yearNum > new Date().getFullYear() + 1
    ) {
      nextErrors.foundingYear = `Enter a valid 4-digit year (1950–${
        new Date().getFullYear() + 1
      }).`;
    }

    if (!startupSummary.trim()) {
      nextErrors.startupSummary = 'Startup Summary is required.';
    }

    if (!previousFunding.trim()) {
      nextErrors.previousFunding =
        'Previous Funding is required (write "Bootstrapped" or "None" if unfunded).';
    }

    if (websiteLink.trim()) {
      const candidate = normalizeOptionalUrl(websiteLink);
      try {
        new URL(candidate);
      } catch {
        nextErrors.websiteLink = 'Enter a valid website URL (e.g. https://yourstartup.com).';
      }
    }

    if (pitchDeckType === 'drive_link') {
      if (!pitchDeckDriveUrl.trim()) {
        nextErrors.pitchDeck = 'Provide a Google Drive or cloud link to your pitch deck.';
      } else {
        try {
          new URL(normalizeOptionalUrl(pitchDeckDriveUrl));
        } catch {
          nextErrors.pitchDeck = 'Enter a valid shareable pitch deck link.';
        }
      }
    } else {
      if (!pitchDeckFile) {
        nextErrors.pitchDeck = 'Upload your pitch deck document (PDF, PPT, PPTX, or DOCX).';
      }
    }

    if (!basedOutOf.trim()) {
      nextErrors.basedOutOf = 'Specify where your startup is based out of.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      let finalDeckUrl = '';
      let finalDeckFilename = '';

      if (pitchDeckType === 'file_upload' && pitchDeckFile) {
        const uploaded = await uploadPitchDeckDocument(pitchDeckFile, startupName);
        finalDeckUrl = uploaded.url;
        finalDeckFilename = uploaded.filename;
      } else {
        finalDeckUrl = normalizeOptionalUrl(pitchDeckDriveUrl);
        finalDeckFilename = 'Google Drive / Cloud Link';
      }

      const resolvedCategory =
        category === 'Other' ? `Other: ${otherCategoryText.trim()}` : category;

      const record = await createRegistration({
        email: email.trim(),
        startup_name: startupName.trim(),
        category: resolvedCategory,
        founding_year: Number(foundingYear),
        startup_summary: startupSummary.trim(),
        competitors: competitors.trim(),
        previous_funding: previousFunding.trim(),
        website_link: normalizeOptionalUrl(websiteLink),
        pitch_deck_type: pitchDeckType,
        pitch_deck_url: finalDeckUrl,
        pitch_deck_filename: finalDeckFilename,
        based_out_of: basedOutOf.trim(),
        source: 'web_form',
      });

      setCreatedRecord(record);
      setStep('success');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit registration right now. Please retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForAnotherStartup = () => {
    setEmail('');
    setStartupName('');
    setCategory('');
    setOtherCategoryText('');
    setFoundingYear('');
    setStartupSummary('');
    setCompetitors('');
    setPreviousFunding('');
    setWebsiteLink('');
    setPitchDeckType('drive_link');
    setPitchDeckDriveUrl('');
    setPitchDeckFile(null);
    setBasedOutOf('');
    setErrors({});
    setSubmitError(null);
    setCreatedRecord(null);
    setStep('gateway');
  };

  return (
    <div
      ref={scrollContainerRef}
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col justify-start overflow-y-auto px-3 pt-16 pb-7 sm:px-5 sm:pt-20 lg:px-7"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col">
        {/* Section Header */}
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2.5 sm:mb-4">
          <div>
            <div className="mb-1 flex items-center gap-2.5">
              <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
                03
              </span>
              <span className="h-[1px] w-10 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
              <span className="font-mono text-[10px] tracking-[0.16em] text-[#9eff1a] uppercase sm:text-[11px]">
                DEADLINE: 10TH JANUARY · GES 2027
              </span>
            </div>
            <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
              Startup Registration
            </h2>
          </div>

          {/* Step Breadcrumb Pill */}
          <div className="flex items-center gap-2 rounded-full border border-[#f0d48a]/25 bg-[#080c14]/90 px-3 py-1 font-mono text-[11px]">
            <span
              className={
                step === 'gateway' ? 'font-semibold text-[#9eff1a]' : 'text-[#e4d5b7]/65'
              }
            >
              1. Form Type
            </span>
            <span className="text-white/25">/</span>
            <span
              className={
                step === 'questions'
                  ? 'font-semibold text-[#9eff1a]'
                  : 'text-[#e4d5b7]/65'
              }
            >
              2. Questionnaire
            </span>
            <span className="text-white/25">/</span>
            <span
              className={
                step === 'success' ? 'font-semibold text-[#9eff1a]' : 'text-[#e4d5b7]/65'
              }
            >
              3. Submitted
            </span>
          </div>
        </div>

        {/* STEP 1: REGISTRATION FORM TYPE GATEWAY */}
        {step === 'gateway' && (
          <div className="flex flex-col gap-4 rounded-2xl border border-[#e4d5b7]/18 bg-[#090d16]/92 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.5)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#f0d48a] uppercase">
                  Select Your Registration Form Type
                </p>
                <p className="mt-0.5 text-xs text-[#e4d5b7]/80 sm:text-sm">
                  Choose the founder application track that matches your venture stage,
                  then complete the 10-question startup dossier.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9eff1a]/30 bg-[#9eff1a]/10 px-3 py-1 font-mono text-[10px] text-[#9eff1a]">
                <Database className="h-3 w-3" />
                <span>
                  {isSupabaseConfigured ? 'Supabase Cloud Live' : 'Database Ready'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:gap-4">
              {REGISTRATION_FORM_TYPES.map((track) => {
                const Icon = track.icon;
                const active = selectedTrack === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setSelectedTrack(track.id)}
                    className={`group relative flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 sm:p-5 ${
                      active
                        ? 'border-[#9eff1a] bg-gradient-to-br from-[#0e1915] via-[#090e18] to-[#070a12] shadow-[0_0_30px_rgba(158,255,26,0.16)]'
                        : 'border-white/10 bg-[#060911]/85 hover:border-[#f0d48a]/45'
                    }`}
                  >
                    <div>
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-mono text-[10px] tracking-[0.16em] text-[#f0d48a] uppercase">
                          {track.badge}
                        </span>
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                            active
                              ? 'border-[#9eff1a] bg-[#9eff1a]/20 text-[#9eff1a]'
                              : 'border-white/15 bg-white/5 text-[#e4d5b7]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <h3 className="font-['Syne'] text-lg font-bold text-white sm:text-xl">
                        {track.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#e4d5b7]/80 sm:text-sm">
                        {track.subtitle}
                      </p>
                    </div>

                    <ul className="mt-4 space-y-1.5 border-t border-white/[0.08] pt-3 text-xs text-white/85">
                      {track.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#9eff1a]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#e4d5b7]/70">
                Required items include startup overview, founding year, funding history,
                location, and pitch deck (Google Drive link or direct file upload).
              </p>
              <button
                type="button"
                onClick={() => setStep('questions')}
                className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#9eff1a] px-5 py-3 font-mono text-xs font-bold tracking-[0.14em] text-[#05060a] uppercase shadow-[0_0_25px_rgba(158,255,26,0.35)] transition-transform hover:scale-[1.02] active:scale-[0.99]"
              >
                <span>Proceed to Startup Questionnaire</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: 10-QUESTION STARTUP FORM */}
        {step === 'questions' && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-4 rounded-2xl border border-[#f0d48a]/25 bg-[#090d16]/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.6)] sm:p-6"
          >
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('gateway')}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-[#e4d5b7] transition-colors hover:border-[#9eff1a] hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Change Form Type</span>
                </button>
                <span className="font-mono text-xs text-[#f0d48a]">
                  {activeTrackMeta.title}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#e4d5b7]/75">
                Fields marked with <strong className="text-[#9eff1a]">*</strong> are
                required
              </span>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-xl border border-red-400/50 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Grid of 10 Fields */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:gap-4">
              {/* 1. Email* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-email"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  1. Email <span className="text-[#9eff1a]">*</span>
                </label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                  aria-invalid={Boolean(errors.email)}
                  placeholder="founder@yourstartup.com"
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.email && (
                  <p className="text-xs text-red-400">{errors.email}</p>
                )}
              </div>

              {/* 2. Name of the Startup* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-startup-name"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  2. Name of the Startup <span className="text-[#9eff1a]">*</span>
                </label>
                <input
                  id="reg-startup-name"
                  name="startup_name"
                  type="text"
                  required
                  value={startupName}
                  onChange={(e) => {
                    setStartupName(e.target.value);
                    if (errors.startupName)
                      setErrors((p) => ({ ...p, startupName: '' }));
                  }}
                  aria-invalid={Boolean(errors.startupName)}
                  placeholder="e.g. Navigo Techlabs Pvt. Ltd."
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.startupName && (
                  <p className="text-xs text-red-400">{errors.startupName}</p>
                )}
              </div>

              {/* 3. Which category applies best to your company?* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-category"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  3. Which category applies best to your company?{' '}
                  <span className="text-[#9eff1a]">*</span>
                </label>
                <select
                  id="reg-category"
                  name="category"
                  required
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    if (errors.category) setErrors((p) => ({ ...p, category: '' }));
                  }}
                  aria-invalid={Boolean(errors.category)}
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#9eff1a]"
                >
                  <option value="" disabled>
                    Select a company category...
                  </option>
                  {STARTUP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#080c15] text-white">
                      {cat === 'Other' ? 'Other (Specify below)' : cat}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="text-xs text-red-400">{errors.category}</p>
                )}

                {category === 'Other' && (
                  <div className="mt-1.5 flex flex-col gap-1">
                    <label
                      htmlFor="reg-category-other"
                      className="font-mono text-[11px] text-[#f0d48a]"
                    >
                      Other: Specify your category <span className="text-[#9eff1a]">*</span>
                    </label>
                    <input
                      id="reg-category-other"
                      name="category_other"
                      type="text"
                      required
                      value={otherCategoryText}
                      onChange={(e) => {
                        setOtherCategoryText(e.target.value);
                        if (errors.otherCategoryText)
                          setErrors((p) => ({ ...p, otherCategoryText: '' }));
                      }}
                      aria-invalid={Boolean(errors.otherCategoryText)}
                      placeholder="Write your startup sector / category..."
                      className="rounded-xl border border-[#f0d48a]/40 bg-[#050811] px-3.5 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#9eff1a]"
                    />
                    {errors.otherCategoryText && (
                      <p className="text-xs text-red-400">
                        {errors.otherCategoryText}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 4. Founding Year* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-founding-year"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  4. Founding Year <span className="text-[#9eff1a]">*</span>
                </label>
                <input
                  id="reg-founding-year"
                  name="founding_year"
                  type="number"
                  inputMode="numeric"
                  min={1950}
                  max={2027}
                  required
                  value={foundingYear}
                  onChange={(e) => {
                    setFoundingYear(e.target.value);
                    if (errors.foundingYear)
                      setErrors((p) => ({ ...p, foundingYear: '' }));
                  }}
                  aria-invalid={Boolean(errors.foundingYear)}
                  placeholder="e.g. 2024"
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.foundingYear && (
                  <p className="text-xs text-red-400">{errors.foundingYear}</p>
                )}
              </div>

              {/* 5. Startup Summary* (Full Width) */}
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label
                  htmlFor="reg-summary"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  5. Startup Summary <span className="text-[#9eff1a]">*</span>
                </label>
                <p className="text-xs text-[#e4d5b7]/70">
                  Let us know in brief what your startup is about, problem solved,
                  traction, and business model.
                </p>
                <textarea
                  id="reg-summary"
                  name="startup_summary"
                  rows={3}
                  required
                  value={startupSummary}
                  onChange={(e) => {
                    setStartupSummary(e.target.value);
                    if (errors.startupSummary)
                      setErrors((p) => ({ ...p, startupSummary: '' }));
                  }}
                  aria-invalid={Boolean(errors.startupSummary)}
                  placeholder="Describe your product, target market, current traction, and revenue model..."
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.startupSummary && (
                  <p className="text-xs text-red-400">{errors.startupSummary}</p>
                )}
              </div>

              {/* 6. Who are your competitor startups? (Optional) */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-competitors"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  6. Who are your competitor startups?{' '}
                  <span className="font-normal text-[#e4d5b7]/55">(Optional)</span>
                </label>
                <input
                  id="reg-competitors"
                  name="competitors"
                  type="text"
                  value={competitors}
                  onChange={(e) => setCompetitors(e.target.value)}
                  placeholder="e.g. Competitor A, Competitor B (or None)"
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
              </div>

              {/* 7. Previous Funding* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-previous-funding"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  7. Previous Funding <span className="text-[#9eff1a]">*</span>
                </label>
                <input
                  id="reg-previous-funding"
                  name="previous_funding"
                  type="text"
                  required
                  value={previousFunding}
                  onChange={(e) => {
                    setPreviousFunding(e.target.value);
                    if (errors.previousFunding)
                      setErrors((p) => ({ ...p, previousFunding: '' }));
                  }}
                  aria-invalid={Boolean(errors.previousFunding)}
                  placeholder="e.g. Bootstrapped / ₹25 Lakhs Angel Grant"
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.previousFunding && (
                  <p className="text-xs text-red-400">{errors.previousFunding}</p>
                )}
              </div>

              {/* 8. Startup Website link (Optional) */}
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label
                  htmlFor="reg-website"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  8. Startup Website link{' '}
                  <span className="font-normal text-[#e4d5b7]/55">(Optional)</span>
                </label>
                <input
                  id="reg-website"
                  name="website_link"
                  type="url"
                  value={websiteLink}
                  onChange={(e) => {
                    setWebsiteLink(e.target.value);
                    if (errors.websiteLink)
                      setErrors((p) => ({ ...p, websiteLink: '' }));
                  }}
                  aria-invalid={Boolean(errors.websiteLink)}
                  placeholder="https://yourstartup.com"
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.websiteLink && (
                  <p className="text-xs text-red-400">{errors.websiteLink}</p>
                )}
              </div>

              {/* 9. Upload your pitch deck here* (2 Options: Drive Link OR Direct Document Upload) */}
              <div className="flex flex-col gap-2 rounded-xl border border-[#f0d48a]/25 bg-[#060912] p-3.5 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-sans text-xs font-semibold text-white sm:text-sm">
                    9. Upload your pitch deck here{' '}
                    <span className="text-[#9eff1a]">*</span>
                  </span>

                  {/* Segmented Toggle for the 2 Options */}
                  <div
                    role="group"
                    aria-label="Pitch deck submission method"
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#090e1a] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPitchDeckType('drive_link');
                        setErrors((p) => ({ ...p, pitchDeck: '' }));
                      }}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-mono text-[11px] transition-all ${
                        pitchDeckType === 'drive_link'
                          ? 'bg-[#9eff1a] font-semibold text-[#05060a]'
                          : 'text-[#e4d5b7] hover:text-white'
                      }`}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>Google Drive Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPitchDeckType('file_upload');
                        setErrors((p) => ({ ...p, pitchDeck: '' }));
                      }}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-mono text-[11px] transition-all ${
                        pitchDeckType === 'file_upload'
                          ? 'bg-[#9eff1a] font-semibold text-[#05060a]'
                          : 'text-[#e4d5b7] hover:text-white'
                      }`}
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      <span>Direct Pitch Deck Document</span>
                    </button>
                  </div>
                </div>

                {pitchDeckType === 'drive_link' ? (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="reg-pitch-drive" className="sr-only">
                      Pitch Deck Google Drive Link
                    </label>
                    <input
                      id="reg-pitch-drive"
                      name="pitch_deck_drive_url"
                      type="url"
                      value={pitchDeckDriveUrl}
                      onChange={(e) => {
                        setPitchDeckDriveUrl(e.target.value);
                        if (errors.pitchDeck)
                          setErrors((p) => ({ ...p, pitchDeck: '' }));
                      }}
                      aria-invalid={Boolean(errors.pitchDeck)}
                      placeholder="https://drive.google.com/file/d/... (Ensure 'Anyone with the link' view access)"
                      className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <input
                      ref={fileInputRef}
                      id="reg-pitch-file"
                      name="pitch_deck_file"
                      type="file"
                      accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setPitchDeckFile(file);
                        if (errors.pitchDeck)
                          setErrors((p) => ({ ...p, pitchDeck: '' }));
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#f0d48a]/40 bg-[#050811] px-4 py-3">
                      <div className="flex items-center gap-2.5 text-xs text-[#e4d5b7]">
                        <FileUp className="h-4 w-4 text-[#9eff1a]" />
                        {pitchDeckFile ? (
                          <span className="font-medium text-white">
                            {pitchDeckFile.name}{' '}
                            <span className="text-[#e4d5b7]/60">
                              ({(pitchDeckFile.size / (1024 * 1024)).toFixed(2)} MB)
                            </span>
                          </span>
                        ) : (
                          <span>
                            Upload PDF, PPT, PPTX, or DOCX (Max 25 MB)
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="cursor-pointer rounded-lg border border-[#9eff1a]/50 bg-[#9eff1a]/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#9eff1a] transition-colors hover:bg-[#9eff1a] hover:text-[#05060a]"
                      >
                        {pitchDeckFile ? 'Replace File' : 'Choose Document'}
                      </button>
                    </div>
                  </div>
                )}

                {errors.pitchDeck && (
                  <p className="text-xs text-red-400">{errors.pitchDeck}</p>
                )}
              </div>

              {/* 10. What is your startup based out of?* */}
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label
                  htmlFor="reg-based-out-of"
                  className="font-sans text-xs font-semibold text-white sm:text-sm"
                >
                  10. What is your startup based out of?{' '}
                  <span className="text-[#9eff1a]">*</span>
                </label>
                <input
                  id="reg-based-out-of"
                  name="based_out_of"
                  type="text"
                  required
                  value={basedOutOf}
                  onChange={(e) => {
                    setBasedOutOf(e.target.value);
                    if (errors.basedOutOf)
                      setErrors((p) => ({ ...p, basedOutOf: '' }));
                  }}
                  aria-invalid={Boolean(errors.basedOutOf)}
                  placeholder="e.g. Bengaluru, Karnataka / Kharagpur, West Bengal"
                  className="rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.basedOutOf && (
                  <p className="text-xs text-red-400">{errors.basedOutOf}</p>
                )}
              </div>
            </div>

            {/* Submit Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <span className="text-xs text-[#e4d5b7]/70">
                Your startup dossier goes straight to the Entrepreneurship Cell, IIT
                Kharagpur shortlisting panel.
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#9eff1a] px-6 py-3 font-mono text-xs font-bold tracking-[0.15em] text-[#05060a] uppercase shadow-[0_0_25px_rgba(158,255,26,0.35)] transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Uploading &amp; Saving...</span>
                  </>
                ) : (
                  <>
                    <span>Submit MAS &apos;27 Application</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: SUBMISSION SUCCESS SUMMARY */}
        {step === 'success' && createdRecord && (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-[#9eff1a]/50 bg-[#091210]/95 p-5 shadow-[0_20px_60px_rgba(158,255,26,0.14)] sm:p-7">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#9eff1a]/20 text-[#9eff1a]">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#9eff1a] uppercase">
                  Application Recorded · GES 2027
                </p>
                <h3 className="font-['Syne'] text-xl font-extrabold text-white sm:text-2xl">
                  {createdRecord.startup_name} is Registered for Million At Stake!
                </h3>
              </div>
            </div>

            <div className="grid w-full grid-cols-1 gap-2.5 rounded-xl border border-white/10 bg-[#05080f] p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <span className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Founder Email
                </span>
                <p className="mt-0.5 truncate font-medium text-white">
                  {createdRecord.email}
                </p>
              </div>
              <div>
                <span className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Category
                </span>
                <p className="mt-0.5 font-medium text-white">
                  {createdRecord.category}
                </p>
              </div>
              <div>
                <span className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Based Out Of
                </span>
                <p className="mt-0.5 font-medium text-white">
                  {createdRecord.based_out_of}
                </p>
              </div>
              <div>
                <span className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Next Milestone
                </span>
                <p className="mt-0.5 font-medium text-[#9eff1a]">
                  23rd Jan · Investor Session
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetForAnotherStartup}
              className="cursor-pointer rounded-xl border border-[#f0d48a]/40 bg-white/5 px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:border-[#9eff1a] hover:text-[#9eff1a]"
            >
              Submit Another Startup Response
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
