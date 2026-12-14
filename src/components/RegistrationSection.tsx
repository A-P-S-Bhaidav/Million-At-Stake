import React, { useState, useRef } from 'react';
import {
  STARTUP_CATEGORIES,
  type PitchDeckType,
  type StartupRegistration,
} from '../types/registration.ts';
import {
  createRegistration,
  uploadPitchDeckDocument,
} from '../lib/registrationsRepo.ts';
import { verifyPitchDeckLink, type LinkAccessStatus } from '../lib/linkAccess.ts';

type DeckLinkCheckState = 'idle' | 'checking' | LinkAccessStatus;

function normalizeOptionalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function RegistrationSection() {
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
  const [deckLinkCheck, setDeckLinkCheck] = useState<DeckLinkCheckState>('idle');
  const [deckLinkProvider, setDeckLinkProvider] = useState<'google' | 'other'>('google');
  const lastCheckedDeckUrl = useRef('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdRecord, setCreatedRecord] = useState<StartupRegistration | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const validateForm = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!startupName.trim()) {
      nextErrors.startupName = 'Startup name is required.';
    }

    if (!category) {
      nextErrors.category = 'Select a company category.';
    } else if (category === 'Other' && !otherCategoryText.trim()) {
      nextErrors.otherCategoryText = 'Please specify your category.';
    }

    const yearNum = Number(foundingYear);
    if (!foundingYear.trim()) {
      nextErrors.foundingYear = 'Founding year is required.';
    } else if (
      !Number.isInteger(yearNum) ||
      yearNum < 1950 ||
      yearNum > new Date().getFullYear() + 1
    ) {
      nextErrors.foundingYear = `Enter a valid year (1950–${
        new Date().getFullYear() + 1
      }).`;
    }

    if (!startupSummary.trim()) {
      nextErrors.startupSummary = 'Startup summary is required.';
    }

    if (!previousFunding.trim()) {
      nextErrors.previousFunding =
        'Previous funding is required (enter "Bootstrapped" or "None" if unfunded).';
    }

    if (websiteLink.trim()) {
      const candidate = normalizeOptionalUrl(websiteLink);
      try {
        new URL(candidate);
      } catch {
        nextErrors.websiteLink = 'Enter a valid website URL.';
      }
    }

    if (pitchDeckType === 'drive_link') {
      if (!pitchDeckDriveUrl.trim()) {
        nextErrors.pitchDeck = 'Provide a shareable link to your pitch deck.';
      } else {
        try {
          new URL(normalizeOptionalUrl(pitchDeckDriveUrl));
        } catch {
          nextErrors.pitchDeck = 'Enter a valid pitch deck link.';
        }
      }
    } else if (!pitchDeckFile) {
      nextErrors.pitchDeck = 'Select a pitch deck file to upload.';
    }

    if (!basedOutOf.trim()) {
      nextErrors.basedOutOf = 'Specify where your startup is based.';
    }

    return nextErrors;
  };

  /**
   * Confirms the pitch deck link opens for someone outside the applicant's
   * account. Returns false when the link is definitely restricted or missing.
   */
  const runDeckLinkCheck = async (rawUrl: string): Promise<boolean> => {
    const normalized = normalizeOptionalUrl(rawUrl);
    if (!normalized) return false;
    try {
      new URL(normalized);
    } catch {
      return false;
    }

    lastCheckedDeckUrl.current = normalized;
    setDeckLinkCheck('checking');
    const result = await verifyPitchDeckLink(normalized);

    // Ignore stale results if the applicant edited the link meanwhile.
    if (lastCheckedDeckUrl.current !== normalized) return true;

    setDeckLinkCheck(result.status);
    setDeckLinkProvider(result.provider);

    if (result.status === 'private') {
      setErrors((p) => ({
        ...p,
        pitchDeck:
          'This link is restricted, so our reviewers cannot open it. Change its sharing to "Anyone with the link" using the steps below.',
      }));
      return false;
    }
    if (result.status === 'not_found') {
      setErrors((p) => ({
        ...p,
        pitchDeck:
          'This link does not open a file. It may be mistyped or deleted. Copy the link again from Google Drive.',
      }));
      return false;
    }
    if (result.status === 'invalid') {
      setErrors((p) => ({ ...p, pitchDeck: 'Enter a valid pitch deck link.' }));
      return false;
    }
    setErrors((p) => ({ ...p, pitchDeck: '' }));
    return true;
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

    if (pitchDeckType === 'drive_link') {
      const accessible = await runDeckLinkCheck(pitchDeckDriveUrl);
      if (!accessible) {
        setIsSubmitting(false);
        document
          .getElementById('reg-pitch-drive')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }

    try {
      let finalDeckUrl = '';
      let finalDeckFilename = '';

      if (pitchDeckType === 'file_upload' && pitchDeckFile) {
        const uploaded = await uploadPitchDeckDocument(pitchDeckFile, startupName);
        finalDeckUrl = uploaded.url;
        finalDeckFilename = uploaded.filename;
      } else {
        finalDeckUrl = normalizeOptionalUrl(pitchDeckDriveUrl);
        finalDeckFilename = 'Google Drive Link';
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
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit registration right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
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
    setDeckLinkCheck('idle');
    lastCheckedDeckUrl.current = '';
    setErrors({});
    setSubmitError(null);
    setCreatedRecord(null);
  };

  const inputBaseClass =
    'w-full rounded-lg border border-white/10 bg-[#07080c] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-white/35';

  return (
    <div
      ref={scrollContainerRef}
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-[76px] pb-4 sm:px-5 sm:pt-[82px] lg:px-6"
    >
      <div className="flex w-full flex-1 flex-col justify-between gap-4">
        {/* Editorial Header */}
        <div className="flex flex-col justify-between gap-2 border-b border-white/[0.08] pb-3.5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]/75">
              Founder Application — GES 2027
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl lg:text-[34px]">
              Startup{' '}
              <span className="font-editorial font-normal italic text-[#f0d48a]">
                Registration
              </span>
            </h2>
          </div>

          <p className="text-xs text-zinc-400">
            Deadline: <span className="font-medium text-white">10 January</span>{' '}
            <span className="mx-1.5 text-white/20">|</span> Required fields marked{' '}
            <span className="text-[#9eff1a]">*</span>
          </p>
        </div>

        {!createdRecord ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex w-full flex-1 flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92"
          >
            <div className="p-5 sm:p-6 lg:px-8 lg:py-6">
              {submitError && (
                <div
                  role="alert"
                  className="mb-5 rounded-lg border border-red-500/35 bg-red-950/30 px-4 py-2.5 text-xs text-red-200"
                >
                  {submitError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2 lg:gap-x-10 lg:gap-y-4.5">
                {/* 1. Email* */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-email"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Email <span className="text-[#9eff1a]">*</span>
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
                    placeholder="founder@company.com"
                    className={inputBaseClass}
                  />
                  {errors.email && (
                    <p className="text-xs text-red-400">{errors.email}</p>
                  )}
                </div>

                {/* 2. Name of the Startup* */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-startup-name"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Name of the Startup <span className="text-[#9eff1a]">*</span>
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
                    placeholder="Registered or operating startup name"
                    className={inputBaseClass}
                  />
                  {errors.startupName && (
                    <p className="text-xs text-red-400">{errors.startupName}</p>
                  )}
                </div>

                {/* 3. Category* */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-category"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Which category applies best to your company?{' '}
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
                    className={inputBaseClass}
                  >
                    <option value="" disabled>
                      Select category
                    </option>
                    {STARTUP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="bg-[#0a0c10] text-white">
                        {cat === 'Other' ? 'Other' : cat}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="text-xs text-red-400">{errors.category}</p>
                  )}

                  {category === 'Other' && (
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
                      placeholder="Specify your startup category"
                      className={`${inputBaseClass} mt-1`}
                    />
                  )}
                  {errors.otherCategoryText && (
                    <p className="text-xs text-red-400">{errors.otherCategoryText}</p>
                  )}
                </div>

                {/* 4. Founding Year* */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-founding-year"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Founding Year <span className="text-[#9eff1a]">*</span>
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
                    placeholder="2024"
                    className={`${inputBaseClass} tabular-nums`}
                  />
                  {errors.foundingYear && (
                    <p className="text-xs text-red-400">{errors.foundingYear}</p>
                  )}
                </div>

                {/* 5. Startup Summary* */}
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="reg-summary"
                      className="text-xs font-medium text-zinc-300"
                    >
                      Startup Summary <span className="text-[#9eff1a]">*</span>
                    </label>
                    <span className="text-[11px] text-zinc-500">
                      Let us know in brief what your startup is about, problem solved, and traction
                    </span>
                  </div>
                  <textarea
                    id="reg-summary"
                    name="startup_summary"
                    rows={2}
                    required
                    value={startupSummary}
                    onChange={(e) => {
                      setStartupSummary(e.target.value);
                      if (errors.startupSummary)
                        setErrors((p) => ({ ...p, startupSummary: '' }));
                    }}
                    aria-invalid={Boolean(errors.startupSummary)}
                    placeholder="Brief overview of product, market, and current traction"
                    className={inputBaseClass}
                  />
                  {errors.startupSummary && (
                    <p className="text-xs text-red-400">{errors.startupSummary}</p>
                  )}
                </div>

                {/* 6. Previous Funding* */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-previous-funding"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Previous Funding <span className="text-[#9eff1a]">*</span>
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
                    placeholder="Bootstrapped / ₹25 Lakhs Angel"
                    className={inputBaseClass}
                  />
                  {errors.previousFunding && (
                    <p className="text-xs text-red-400">{errors.previousFunding}</p>
                  )}
                </div>

                {/* 7. Competitor Startups */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-competitors"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Who are your competitor startups?
                  </label>
                  <input
                    id="reg-competitors"
                    name="competitors"
                    type="text"
                    value={competitors}
                    onChange={(e) => setCompetitors(e.target.value)}
                    placeholder="Optional"
                    className={inputBaseClass}
                  />
                </div>

                {/* 8. Based Out Of* */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-based-out-of"
                    className="text-xs font-medium text-zinc-300"
                  >
                    What is your startup based out of?{' '}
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
                    placeholder="City, State"
                    className={inputBaseClass}
                  />
                  {errors.basedOutOf && (
                    <p className="text-xs text-red-400">{errors.basedOutOf}</p>
                  )}
                </div>

                {/* 9. Startup Website link */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="reg-website"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Startup Website link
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
                    placeholder="https://company.com (Optional)"
                    className={inputBaseClass}
                  />
                  {errors.websiteLink && (
                    <p className="text-xs text-red-400">{errors.websiteLink}</p>
                  )}
                </div>

                {/* 10. Upload your pitch deck here* */}
                <div className="flex flex-col gap-2 md:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-300">
                      Upload your pitch deck here{' '}
                      <span className="text-[#9eff1a]">*</span>
                    </span>

                    <div
                      role="group"
                      aria-label="Pitch deck submission method"
                      className="flex rounded-lg border border-white/10 bg-[#07080c] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPitchDeckType('drive_link');
                          setErrors((p) => ({ ...p, pitchDeck: '' }));
                        }}
                        className={`cursor-pointer rounded-md px-3 py-1 text-xs transition-colors ${
                          pitchDeckType === 'drive_link'
                            ? 'bg-white font-semibold text-[#05060a]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Google Drive Link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPitchDeckType('file_upload');
                          setErrors((p) => ({ ...p, pitchDeck: '' }));
                        }}
                        className={`cursor-pointer rounded-md px-3 py-1 text-xs transition-colors ${
                          pitchDeckType === 'file_upload'
                            ? 'bg-white font-semibold text-[#05060a]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Upload Document
                      </button>
                    </div>
                  </div>

                  {pitchDeckType === 'drive_link' ? (
                    <input
                      id="reg-pitch-drive"
                      name="pitch_deck_drive_url"
                      type="url"
                      aria-label="Pitch Deck Drive Link"
                      value={pitchDeckDriveUrl}
                      onChange={(e) => {
                        setPitchDeckDriveUrl(e.target.value);
                        lastCheckedDeckUrl.current = '';
                        setDeckLinkCheck('idle');
                        if (errors.pitchDeck)
                          setErrors((p) => ({ ...p, pitchDeck: '' }));
                      }}
                      onBlur={() => {
                        const normalized = normalizeOptionalUrl(pitchDeckDriveUrl);
                        if (normalized && normalized !== lastCheckedDeckUrl.current) {
                          void runDeckLinkCheck(pitchDeckDriveUrl);
                        }
                      }}
                      aria-invalid={Boolean(errors.pitchDeck)}
                      aria-describedby="reg-pitch-drive-status"
                      placeholder="https://drive.google.com/file/d/... (sharing must be set to Anyone with the link)"
                      className={inputBaseClass}
                    />
                  ) : (
                    <div>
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
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-white/15 bg-[#07080c] px-3.5 py-2.5">
                        <span className="truncate text-xs text-zinc-400 sm:text-sm">
                          {pitchDeckFile
                            ? `${pitchDeckFile.name} (${(
                                pitchDeckFile.size /
                                (1024 * 1024)
                              ).toFixed(2)} MB)`
                            : 'Accepted formats: PDF, PPT, PPTX, DOCX (Max 25 MB)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="cursor-pointer rounded-md border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white transition-colors hover:border-white/35"
                        >
                          {pitchDeckFile ? 'Change File' : 'Browse File'}
                        </button>
                      </div>
                    </div>
                  )}

                  {errors.pitchDeck && (
                    <p className="text-xs text-red-400">{errors.pitchDeck}</p>
                  )}

                  {pitchDeckType === 'drive_link' && (
                    <div id="reg-pitch-drive-status" aria-live="polite">
                      {deckLinkCheck === 'checking' && (
                        <p className="text-xs text-zinc-400">
                          Checking that reviewers can open this link...
                        </p>
                      )}
                      {deckLinkCheck === 'public' && !errors.pitchDeck && (
                        <p className="text-xs text-[#9eff1a]">
                          Link is accessible. Reviewers will be able to open your pitch deck.
                        </p>
                      )}
                      {deckLinkCheck === 'unknown' && !errors.pitchDeck && (
                        <p className="text-xs text-amber-300/90">
                          We could not verify this link automatically. Please make sure its
                          sharing is set to &ldquo;Anyone with the link&rdquo; before submitting.
                        </p>
                      )}

                      {deckLinkCheck === 'private' && (
                        <div className="mt-1 rounded-lg border border-amber-400/30 bg-amber-950/20 p-4">
                          <p className="text-sm font-medium text-amber-200">
                            Your pitch deck link is private
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                            Only people you have personally invited can open it right now.
                            Make it viewable by link, then paste it again:
                          </p>

                          {deckLinkProvider === 'google' ? (
                            <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-300 marker:text-zinc-500">
                              <li>Open the pitch deck in Google Drive, Docs, or Slides.</li>
                              <li>
                                Click the <span className="font-medium text-white">Share</span>{' '}
                                button (top-right corner). In Drive, you can also right-click
                                the file and choose <span className="font-medium text-white">Share</span>.
                              </li>
                              <li>
                                Under <span className="font-medium text-white">General access</span>,
                                change <span className="font-medium text-white">Restricted</span> to{' '}
                                <span className="font-medium text-white">Anyone with the link</span>.
                              </li>
                              <li>
                                Keep the role on the right set to{' '}
                                <span className="font-medium text-white">Viewer</span>.
                              </li>
                              <li>
                                Click <span className="font-medium text-white">Copy link</span>, then{' '}
                                <span className="font-medium text-white">Done</span>.
                              </li>
                              <li>Paste the link into the field above and check it again.</li>
                            </ol>
                          ) : (
                            <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-300 marker:text-zinc-500">
                              <li>Open the file&rsquo;s sharing settings in your storage service.</li>
                              <li>
                                Allow access for{' '}
                                <span className="font-medium text-white">anyone with the link</span>{' '}
                                (view only), with no sign-in required.
                              </li>
                              <li>Copy the new link, paste it above, and check it again.</li>
                            </ol>
                          )}

                          <p className="mt-3 text-[11px] text-zinc-500">
                            If your organisation&rsquo;s Google Workspace blocks sharing outside
                            the organisation, switch to{' '}
                            <span className="text-zinc-300">Upload Document</span> above instead.
                          </p>

                          <button
                            type="button"
                            onClick={() => void runDeckLinkCheck(pitchDeckDriveUrl)}
                            className="mt-3 cursor-pointer rounded-md border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/35"
                          >
                            I&rsquo;ve updated sharing — check again
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#08090d] px-5 py-3.5 sm:px-6 lg:px-8">
              <span className="text-xs text-zinc-500">
                Shortlisted startups will be notified ahead of the 23 January investor session.
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer rounded-lg bg-[#9eff1a] px-6 py-2.5 text-xs font-semibold text-[#05060a] transition-colors hover:bg-[#b5ff4d] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {isSubmitting
                  ? deckLinkCheck === 'checking'
                    ? 'Verifying pitch deck link...'
                    : 'Submitting Application...'
                  : 'Submit Application'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mx-auto my-auto flex w-full max-w-xl flex-col items-start gap-4 rounded-xl border border-white/10 bg-[#0a0c10] p-7">
            <span className="inline-block rounded-md bg-[#9eff1a]/15 px-2.5 py-1 text-xs font-medium text-[#9eff1a]">
              Application Received
            </span>
            <div>
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl">
                {createdRecord.startup_name} is registered for Million At Stake
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Confirmation and shortlisting updates will be sent to{' '}
                <span className="font-medium text-white">{createdRecord.email}</span>{' '}
                ahead of the 23 January Online Investor Session.
              </p>
            </div>

            <button
              type="button"
              onClick={resetForm}
              className="mt-2 cursor-pointer rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-white/30"
            >
              Submit Another Application
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
