import React, { useState, useRef } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileUp,
  Link2,
  AlertCircle,
  Loader2,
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
      nextErrors.startupName = 'Name of the Startup is required.';
    }

    if (!category) {
      nextErrors.category = 'Select the category that best applies to your company.';
    } else if (category === 'Other' && !otherCategoryText.trim()) {
      nextErrors.otherCategoryText = 'Please specify your category.';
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
        nextErrors.websiteLink = 'Enter a valid website URL.';
      }
    }

    if (pitchDeckType === 'drive_link') {
      if (!pitchDeckDriveUrl.trim()) {
        nextErrors.pitchDeck = 'Provide a Google Drive link to your pitch deck.';
      } else {
        try {
          new URL(normalizeOptionalUrl(pitchDeckDriveUrl));
        } catch {
          nextErrors.pitchDeck = 'Enter a valid shareable pitch deck link.';
        }
      }
    } else {
      if (!pitchDeckFile) {
        nextErrors.pitchDeck = 'Upload your pitch deck document.';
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
    setErrors({});
    setSubmitError(null);
    setCreatedRecord(null);
  };

  return (
    <div
      ref={scrollContainerRef}
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-2 pt-[76px] pb-4 sm:px-2.5 sm:pt-[80px] lg:px-3 lg:pt-[84px]"
    >
      <div className="flex w-full flex-1 flex-col">
        {/* Clear Centered Header with Breathing Space Below Navbar */}
        <div className="mb-3.5 flex flex-col items-center text-center">
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Startup Registration
          </h2>
          <p className="mt-1 text-xs text-[#e4d5b7]/80 sm:text-sm">
            Application Deadline: 10th January · Fields marked with{' '}
            <span className="font-semibold text-[#9eff1a]">*</span> are required
          </p>
        </div>

        {!createdRecord ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mx-auto flex w-full flex-1 flex-col justify-between gap-5 rounded-2xl border border-[#f0d48a]/22 bg-[#090d16]/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] sm:p-6 lg:px-10 lg:py-7"
          >
            {submitError && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-xl border border-red-400/50 bg-red-950/40 px-4 py-2.5 text-xs text-red-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Clean, Spacious 2-Column Balanced Form Grid (Zero 4-column crowding) */}
            <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2 lg:gap-x-10 lg:gap-y-5">
              {/* Row 1, Col 1: Email* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-email"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  placeholder="founder@yourstartup.com"
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.email && (
                  <p className="text-xs text-red-400">{errors.email}</p>
                )}
              </div>

              {/* Row 1, Col 2: Name of the Startup* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-startup-name"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  placeholder="Enter your startup name"
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.startupName && (
                  <p className="text-xs text-red-400">{errors.startupName}</p>
                )}
              </div>

              {/* Row 2, Col 1: Category* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-category"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#9eff1a]"
                >
                  <option value="" disabled>
                    Select a category...
                  </option>
                  {STARTUP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#080c15] text-white">
                      {cat === 'Other' ? 'Other:' : cat}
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
                    placeholder="Write your startup category..."
                    className="mt-1.5 rounded-xl border border-[#f0d48a]/40 bg-[#050811] px-4 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-[#9eff1a]"
                  />
                )}
                {errors.otherCategoryText && (
                  <p className="text-xs text-red-400">{errors.otherCategoryText}</p>
                )}
              </div>

              {/* Row 2, Col 2: Founding Year* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-founding-year"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  placeholder="e.g. 2024"
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.foundingYear && (
                  <p className="text-xs text-red-400">{errors.foundingYear}</p>
                )}
              </div>

              {/* Row 3, Full Width: Startup Summary* */}
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label
                  htmlFor="reg-summary"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
                >
                  Startup Summary <span className="text-[#9eff1a]">*</span>{' '}
                  <span className="font-normal text-[#e4d5b7]/65">
                    (Let us know in brief what your startup is about, etc.)
                  </span>
                </label>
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
                  placeholder="Briefly describe your startup, problem solved, traction, and business model..."
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.startupSummary && (
                  <p className="text-xs text-red-400">{errors.startupSummary}</p>
                )}
              </div>

              {/* Row 4, Col 1: Previous Funding* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-previous-funding"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  placeholder="e.g. Bootstrapped / ₹25 Lakhs Angel"
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.previousFunding && (
                  <p className="text-xs text-red-400">{errors.previousFunding}</p>
                )}
              </div>

              {/* Row 4, Col 2: Competitor Startups */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-competitors"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
              </div>

              {/* Row 5, Col 1: Based Out Of* */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-based-out-of"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  placeholder="e.g. Bengaluru, Karnataka"
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.basedOutOf && (
                  <p className="text-xs text-red-400">{errors.basedOutOf}</p>
                )}
              </div>

              {/* Row 5, Col 2: Startup Website link */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-website"
                  className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]"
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
                  placeholder="https://yourstartup.com (Optional)"
                  className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
                />
                {errors.websiteLink && (
                  <p className="text-xs text-red-400">{errors.websiteLink}</p>
                )}
              </div>

              {/* Row 6, Full Width: Upload your pitch deck here* */}
              <div className="flex flex-col gap-2.5 rounded-xl border border-[#f0d48a]/22 bg-[#060912] p-4 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-sans text-xs font-semibold tracking-wide text-white/95 sm:text-[13px]">
                    Upload your pitch deck here{' '}
                    <span className="text-[#9eff1a]">*</span>
                  </span>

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
                      className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-sans text-xs transition-all ${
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
                      className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-sans text-xs transition-all ${
                        pitchDeckType === 'file_upload'
                          ? 'bg-[#9eff1a] font-semibold text-[#05060a]'
                          : 'text-[#e4d5b7] hover:text-white'
                      }`}
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      <span>Upload Document</span>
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
                      if (errors.pitchDeck)
                        setErrors((p) => ({ ...p, pitchDeck: '' }));
                    }}
                    aria-invalid={Boolean(errors.pitchDeck)}
                    placeholder="https://drive.google.com/file/d/... (Make sure view access is enabled)"
                    className="rounded-xl border border-white/15 bg-[#050811] px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-[#9eff1a]"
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
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#f0d48a]/40 bg-[#050811] px-4 py-2.5">
                      <span className="truncate text-xs text-[#e4d5b7] sm:text-sm">
                        {pitchDeckFile
                          ? `${pitchDeckFile.name} (${(
                              pitchDeckFile.size /
                              (1024 * 1024)
                            ).toFixed(2)} MB)`
                          : 'Upload PDF, PPT, PPTX, or DOCX (Max 25 MB)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="cursor-pointer rounded-lg border border-[#9eff1a]/50 bg-[#9eff1a]/15 px-3.5 py-1.5 font-sans text-xs font-semibold text-[#9eff1a] transition-colors hover:bg-[#9eff1a] hover:text-[#05060a]"
                      >
                        {pitchDeckFile ? 'Change Document' : 'Choose Document'}
                      </button>
                    </div>
                  </div>
                )}

                {errors.pitchDeck && (
                  <p className="text-xs text-red-400">{errors.pitchDeck}</p>
                )}
              </div>
            </div>

            {/* Centered Submit Button */}
            <div className="flex items-center justify-center border-t border-white/10 pt-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#9eff1a] px-8 py-3 font-sans text-sm font-bold text-[#05060a] shadow-[0_0_25px_rgba(158,255,26,0.35)] transition-all hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting Application...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Registration</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* Submission Confirmation */
          <div className="mx-auto my-auto flex w-full max-w-2xl flex-col items-center gap-4 rounded-2xl border border-[#9eff1a]/50 bg-[#091210]/95 p-7 text-center shadow-[0_20px_60px_rgba(158,255,26,0.14)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#9eff1a]/20 text-[#9eff1a]">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-['Syne'] text-xl font-extrabold text-white sm:text-2xl">
                Registration Submitted for {createdRecord.startup_name}
              </h3>
              <p className="mt-1 text-xs text-[#e4d5b7]/80 sm:text-sm">
                Thank you for applying to Million At Stake at GES 2027. Shortlisted
                founders will be contacted at{' '}
                <strong className="text-white">{createdRecord.email}</strong> ahead of
                the 23rd January Online Investor Session.
              </p>
            </div>

            <button
              type="button"
              onClick={resetForm}
              className="cursor-pointer rounded-xl border border-[#f0d48a]/40 bg-white/5 px-5 py-2 font-sans text-xs font-semibold text-white transition-colors hover:border-[#9eff1a] hover:text-[#9eff1a]"
            >
              Register Another Startup
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
