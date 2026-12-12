import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  LogOut,
  PlusCircle,
  Download,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ExternalLink,
  Trash2,
  X,
  Database,
  Radio,
  RotateCcw,
} from 'lucide-react';
import AdminAuthGate from './AdminAuthGate.tsx';
import AdminImportModal from './AdminImportModal.tsx';
import {
  CANONICAL_SHOWCASE_COLUMNS,
  STARTUP_CATEGORIES,
  type StartupRegistration,
} from '../../types/registration.ts';
import {
  listRegistrations,
  deleteRegistrationById,
  subscribeToLiveRegistrations,
} from '../../lib/registrationsRepo.ts';
import { exportShowcasedRegistrations } from '../../lib/bulkImportValidator.ts';
import { isSupabaseConfigured } from '../../lib/supabase.ts';

interface AdminPortalProps {
  onBackToSite: () => void;
}

type SortOption =
  | 'newest'
  | 'oldest'
  | 'name_asc'
  | 'name_desc'
  | 'year_desc'
  | 'year_asc';

function AdminDashboardView({
  adminEmail,
  onSignOut,
  onBackToSite,
}: {
  adminEmail: string;
  onSignOut: () => void;
  onBackToSite: () => void;
}) {
  const [rows, setRows] = useState<StartupRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(new Date());
  const [livePulse, setLivePulse] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<StartupRegistration | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Advanced Filter States
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [minYear, setMinYear] = useState('');
  const [maxYear, setMaxYear] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [deckTypeFilter, setDeckTypeFilter] = useState<
    'all' | 'drive_link' | 'file_upload'
  >('all');
  const [sourceFilter, setSourceFilter] = useState<
    'all' | 'web_form' | 'google_sheet' | 'csv_import' | 'xlsx_import'
  >('all');
  const [onlyWithWebsite, setOnlyWithWebsite] = useState(false);
  const [onlyWithCompetitors, setOnlyWithCompetitors] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const fetchAll = useCallback(async (triggerPulse = false) => {
    try {
      const data = await listRegistrations();
      setRows(data);
      setLoadError(null);
      setLastSyncedAt(new Date());
      if (triggerPulse) {
        setLivePulse(true);
        setTimeout(() => setLivePulse(false), 1400);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to fetch registrations.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll(false);
    const unsubscribe = subscribeToLiveRegistrations(() => {
      void fetchAll(true);
    });
    return unsubscribe;
  }, [fetchAll]);

  const availableCategoryChoices = useMemo(() => {
    const base = new Set<string>(
      STARTUP_CATEGORIES.filter((c) => c !== 'Other')
    );
    let hasOther = false;
    rows.forEach((r) => {
      if (r.category.startsWith('Other')) {
        hasOther = true;
      } else if (r.category) {
        base.add(r.category);
      }
    });
    const list = Array.from(base);
    if (hasOther || rows.some((r) => r.category.startsWith('Other'))) {
      list.push('Other');
    } else {
      list.push('Other');
    }
    return list;
  }, [rows]);

  const toggleCategoryChip = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count++;
    if (selectedCategories.length > 0) count++;
    if (minYear.trim() || maxYear.trim()) count++;
    if (locationQuery.trim()) count++;
    if (deckTypeFilter !== 'all') count++;
    if (sourceFilter !== 'all') count++;
    if (onlyWithWebsite) count++;
    if (onlyWithCompetitors) count++;
    return count;
  }, [
    searchQuery,
    selectedCategories,
    minYear,
    maxYear,
    locationQuery,
    deckTypeFilter,
    sourceFilter,
    onlyWithWebsite,
    onlyWithCompetitors,
  ]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategories([]);
    setMinYear('');
    setMaxYear('');
    setLocationQuery('');
    setDeckTypeFilter('all');
    setSourceFilter('all');
    setOnlyWithWebsite(false);
    setOnlyWithCompetitors(false);
    setSortBy('newest');
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const locQ = locationQuery.trim().toLowerCase();
    const minY = minYear.trim() ? Number(minYear) : null;
    const maxY = maxYear.trim() ? Number(maxYear) : null;

    const matching = rows.filter((row) => {
      if (q) {
        const haystack = [
          row.email,
          row.startup_name,
          row.category,
          String(row.founding_year),
          row.startup_summary,
          row.competitors,
          row.previous_funding,
          row.website_link,
          row.based_out_of,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (selectedCategories.length > 0) {
        const catMatches = selectedCategories.some((sel) => {
          if (sel === 'Other') {
            return (
              row.category.toLowerCase().startsWith('other') ||
              !STARTUP_CATEGORIES.slice(0, -1).includes(
                row.category as (typeof STARTUP_CATEGORIES)[number]
              )
            );
          }
          return row.category.toLowerCase() === sel.toLowerCase();
        });
        if (!catMatches) return false;
      }

      if (minY !== null && Number.isFinite(minY) && row.founding_year < minY) {
        return false;
      }
      if (maxY !== null && Number.isFinite(maxY) && row.founding_year > maxY) {
        return false;
      }

      if (locQ && !row.based_out_of.toLowerCase().includes(locQ)) {
        return false;
      }

      if (deckTypeFilter !== 'all' && row.pitch_deck_type !== deckTypeFilter) {
        return false;
      }

      if (sourceFilter !== 'all' && row.source !== sourceFilter) {
        return false;
      }

      if (onlyWithWebsite && !row.website_link.trim()) {
        return false;
      }

      if (onlyWithCompetitors && !row.competitors.trim()) {
        return false;
      }

      return true;
    });

    return matching.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        case 'name_asc':
          return a.startup_name.localeCompare(b.startup_name);
        case 'name_desc':
          return b.startup_name.localeCompare(a.startup_name);
        case 'year_desc':
          return b.founding_year - a.founding_year;
        case 'year_asc':
          return a.founding_year - b.founding_year;
        case 'newest':
        default:
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
      }
    });
  }, [
    rows,
    searchQuery,
    selectedCategories,
    minYear,
    maxYear,
    locationQuery,
    deckTypeFilter,
    sourceFilter,
    onlyWithWebsite,
    onlyWithCompetitors,
    sortBy,
  ]);

  const stats = useMemo(() => {
    const categories = new Set(rows.map((r) => r.category));
    const cities = new Set(
      rows.map((r) => r.based_out_of.trim().toLowerCase()).filter(Boolean)
    );
    const directUploads = rows.filter(
      (r) => r.pitch_deck_type === 'file_upload'
    ).length;
    return {
      total: rows.length,
      categoriesCount: categories.size,
      citiesCount: cities.size,
      directUploads,
    };
  }, [rows]);

  const handleDelete = async (row: StartupRegistration) => {
    try {
      await deleteRegistrationById(row.id);
      if (selectedRow?.id === row.id) {
        setSelectedRow(null);
      }
      await fetchAll(true);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-y-auto bg-[#05060a] text-white">
      {/* Top Admin Command Bar */}
      <header className="sticky top-0 z-30 border-b border-[#f0d48a]/20 bg-[#070a12]/95 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-[#e4d5b7] transition-colors hover:border-[#9eff1a] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>MAS Website</span>
            </button>

            <div className="flex items-center gap-2.5">
              <img
                src="/mas-logo.png"
                alt="Million At Stake"
                className="hidden h-7 w-auto object-contain sm:block"
              />
              <div>
                <h1 className="font-['Syne'] text-base font-extrabold text-white sm:text-lg">
                  MAS &apos;27 Live Startup Database
                </h1>
                <div className="flex items-center gap-2 font-mono text-[10px] text-[#e4d5b7]/75">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      livePulse ? 'text-[#9eff1a]' : 'text-[#9eff1a]/85'
                    }`}
                  >
                    <Radio
                      className={`h-3 w-3 ${livePulse ? 'animate-ping' : ''}`}
                    />
                    <span>
                      {isSupabaseConfigured
                        ? 'Supabase Realtime Live'
                        : 'Realtime Sync Active (Connect .env for Cloud)'}
                    </span>
                  </span>
                  <span>·</span>
                  <span>Synced {lastSyncedAt.toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Admin Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#9eff1a] px-3.5 py-2 font-mono text-xs font-bold tracking-wider text-[#05060a] uppercase shadow-[0_0_20px_rgba(158,255,26,0.3)] transition-transform hover:scale-[1.02]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Add Sheet / CSV / XLSX</span>
            </button>

            <button
              type="button"
              onClick={() => exportShowcasedRegistrations(filteredRows, 'csv')}
              disabled={filteredRows.length === 0}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f0d48a]/35 bg-[#0b101c] px-3 py-2 font-mono text-xs text-[#f0d48a] transition-colors hover:border-[#9eff1a] hover:text-white disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export .CSV</span>
            </button>

            <button
              type="button"
              onClick={() => exportShowcasedRegistrations(filteredRows, 'xlsx')}
              disabled={filteredRows.length === 0}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f0d48a]/35 bg-[#0b101c] px-3 py-2 font-mono text-xs text-[#f0d48a] transition-colors hover:border-[#9eff1a] hover:text-white disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export .XLSX</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchAll(true)}
              title="Refresh live data"
              aria-label="Refresh live data"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#e4d5b7] hover:border-[#9eff1a] hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            <div className="hidden h-5 w-[1px] bg-white/15 lg:block" />

            <span className="hidden font-mono text-[11px] text-[#e4d5b7]/75 xl:inline">
              {adminEmail}
            </span>

            <button
              type="button"
              onClick={onSignOut}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-950/30 px-3 py-2 font-mono text-xs text-red-200 hover:border-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] space-y-4 px-4 py-5 sm:px-6">
        {bannerNotice && (
          <div className="flex items-center justify-between rounded-xl border border-[#9eff1a]/50 bg-[#0b1913] px-4 py-2.5 text-xs text-[#9eff1a]">
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Dismiss notification"
              className="cursor-pointer text-white/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loadError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/45 bg-red-950/40 px-4 py-3 text-xs text-red-200"
          >
            {loadError}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#f0d48a]/22 bg-[#090d16] p-4">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#f0d48a] uppercase">
              Total Registered Startups
            </span>
            <p className="mt-1 font-['Syne'] text-2xl font-extrabold text-white sm:text-3xl">
              {stats.total}
            </p>
            <p className="font-mono text-[11px] text-[#9eff1a]">
              Showing {filteredRows.length} after filters
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#090d16] p-4">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#e4d5b7]/75 uppercase">
              Active Sectors
            </span>
            <p className="mt-1 font-['Syne'] text-2xl font-extrabold text-white sm:text-3xl">
              {stats.categoriesCount}
            </p>
            <p className="font-mono text-[11px] text-[#e4d5b7]/65">
              Startup categories represented
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#090d16] p-4">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#e4d5b7]/75 uppercase">
              Startup Hubs / Cities
            </span>
            <p className="mt-1 font-['Syne'] text-2xl font-extrabold text-white sm:text-3xl">
              {stats.citiesCount}
            </p>
            <p className="font-mono text-[11px] text-[#e4d5b7]/65">
              Distinct geographic bases
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#090d16] p-4">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#e4d5b7]/75 uppercase">
              Pitch Decks Submitted
            </span>
            <p className="mt-1 font-['Syne'] text-2xl font-extrabold text-white sm:text-3xl">
              {stats.total}
            </p>
            <p className="font-mono text-[11px] text-[#f0d48a]">
              {stats.directUploads} Direct Files · {stats.total - stats.directUploads}{' '}
              Drive Links
            </p>
          </div>
        </div>

        {/* Semantic <search> Advanced Data Filtering Console */}
        <search className="block rounded-2xl border border-[#e4d5b7]/18 bg-[#090d16] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Global Keyword Input */}
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#e4d5b7]/55" />
              <label htmlFor="admin-global-search" className="sr-only">
                Search startups, emails, summaries, funding, or cities
              </label>
              <input
                id="admin-global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search startup name, founder email, summary, competitors, funding, or city..."
                className="w-full rounded-xl border border-white/15 bg-[#050811] py-2.5 pr-4 pl-10 text-sm text-white placeholder-white/35 outline-none transition-colors focus:border-[#9eff1a]"
              />
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="admin-sort-select"
                className="font-mono text-[11px] text-[#e4d5b7]/75"
              >
                Sort:
              </label>
              <select
                id="admin-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-xl border border-white/15 bg-[#050811] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#9eff1a]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="name_asc">Startup Name (A → Z)</option>
                <option value="name_desc">Startup Name (Z → A)</option>
                <option value="year_desc">Founding Year (Newest)</option>
                <option value="year_asc">Founding Year (Oldest)</option>
              </select>

              <button
                type="button"
                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs transition-colors ${
                  showAdvancedFilters || activeFilterCount > 0
                    ? 'border-[#9eff1a] bg-[#9eff1a]/15 text-[#9eff1a]'
                    : 'border-white/15 bg-white/5 text-[#e4d5b7]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="flex cursor-pointer items-center gap-1 rounded-xl border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-3 py-2 font-mono text-xs text-[#f0d48a] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="mt-3.5 space-y-3 border-t border-white/10 pt-3.5">
              {/* Multi-Select Category Chips */}
              <div>
                <span className="mb-1.5 block font-mono text-[10px] tracking-[0.15em] text-[#f0d48a] uppercase">
                  Filter by Company Category (Multi-Select)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {availableCategoryChoices.map((cat) => {
                    const active = selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategoryChip(cat)}
                        className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[11px] transition-all ${
                          active
                            ? 'border-[#9eff1a] bg-[#9eff1a] font-bold text-[#05060a]'
                            : 'border-white/10 bg-[#050811] text-[#e4d5b7]/85 hover:border-[#f0d48a]/40 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Founding Year Range, Location, Deck Type, Source, Boolean Toggles */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <div>
                  <label
                    htmlFor="filter-min-year"
                    className="mb-1 block font-mono text-[10px] text-[#e4d5b7]/75 uppercase"
                  >
                    Founding Year From
                  </label>
                  <input
                    id="filter-min-year"
                    type="number"
                    placeholder="e.g. 2020"
                    value={minYear}
                    onChange={(e) => setMinYear(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#050811] px-3 py-1.5 text-xs text-white outline-none focus:border-[#9eff1a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="filter-max-year"
                    className="mb-1 block font-mono text-[10px] text-[#e4d5b7]/75 uppercase"
                  >
                    Founding Year To
                  </label>
                  <input
                    id="filter-max-year"
                    type="number"
                    placeholder="e.g. 2027"
                    value={maxYear}
                    onChange={(e) => setMaxYear(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#050811] px-3 py-1.5 text-xs text-white outline-none focus:border-[#9eff1a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="filter-location"
                    className="mb-1 block font-mono text-[10px] text-[#e4d5b7]/75 uppercase"
                  >
                    Based Out Of (City/State)
                  </label>
                  <input
                    id="filter-location"
                    type="text"
                    placeholder="e.g. Bengaluru"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#050811] px-3 py-1.5 text-xs text-white outline-none focus:border-[#9eff1a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="filter-deck-type"
                    className="mb-1 block font-mono text-[10px] text-[#e4d5b7]/75 uppercase"
                  >
                    Pitch Deck Format
                  </label>
                  <select
                    id="filter-deck-type"
                    value={deckTypeFilter}
                    onChange={(e) =>
                      setDeckTypeFilter(
                        e.target.value as 'all' | 'drive_link' | 'file_upload'
                      )
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#050811] px-3 py-1.5 text-xs text-white outline-none focus:border-[#9eff1a]"
                  >
                    <option value="all">All Pitch Decks</option>
                    <option value="drive_link">Google Drive Link</option>
                    <option value="file_upload">Direct Document Upload</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="filter-source"
                    className="mb-1 block font-mono text-[10px] text-[#e4d5b7]/75 uppercase"
                  >
                    Ingestion Source
                  </label>
                  <select
                    id="filter-source"
                    value={sourceFilter}
                    onChange={(e) =>
                      setSourceFilter(
                        e.target.value as
                          | 'all'
                          | 'web_form'
                          | 'google_sheet'
                          | 'csv_import'
                          | 'xlsx_import'
                      )
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#050811] px-3 py-1.5 text-xs text-white outline-none focus:border-[#9eff1a]"
                  >
                    <option value="all">All Sources</option>
                    <option value="web_form">Website Form</option>
                    <option value="google_sheet">Google Sheet</option>
                    <option value="csv_import">CSV Import</option>
                    <option value="xlsx_import">XLSX Import</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end gap-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#e4d5b7]">
                    <input
                      type="checkbox"
                      checked={onlyWithWebsite}
                      onChange={(e) => setOnlyWithWebsite(e.target.checked)}
                      className="accent-[#9eff1a]"
                    />
                    <span>Has Website Link</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#e4d5b7]">
                    <input
                      type="checkbox"
                      checked={onlyWithCompetitors}
                      onChange={(e) => setOnlyWithCompetitors(e.target.checked)}
                      className="accent-[#9eff1a]"
                    />
                    <span>Lists Competitors</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </search>

        {/* Showcasing Data Table (Exact 10 CANONICAL_SHOWCASE_COLUMNS) */}
        <div className="overflow-hidden rounded-2xl border border-[#f0d48a]/22 bg-[#090d16] shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#9eff1a]" />
              <span className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                Showcasing Startup Registrations ({filteredRows.length})
              </span>
            </div>
            <span className="font-mono text-[11px] text-[#e4d5b7]/65">
              Click any row to inspect full startup dossier
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#050811] font-mono text-[11px] tracking-wider text-[#f0d48a] uppercase">
                  {CANONICAL_SHOWCASE_COLUMNS.map((header) => (
                    <th key={header} className="px-3.5 py-3 font-semibold">
                      {header}
                    </th>
                  ))}
                  <th className="px-3.5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.07]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={CANONICAL_SHOWCASE_COLUMNS.length + 1}
                      className="px-4 py-12 text-center font-mono text-xs text-[#e4d5b7]/70"
                    >
                      Loading live startup registrations...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={CANONICAL_SHOWCASE_COLUMNS.length + 1}
                      className="px-4 py-12 text-center text-sm text-[#e4d5b7]/75"
                    >
                      {rows.length === 0
                        ? 'No startup registrations yet. Submit a test response on the Registration section or click "Add Sheet / CSV / XLSX" above.'
                        : 'No startups match the active filter criteria.'}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedRow(row)}
                      className="cursor-pointer transition-colors hover:bg-white/[0.04]"
                    >
                      {/* 1. Email */}
                      <td className="max-w-[180px] truncate px-3.5 py-3 font-mono text-[11px] text-[#e4d5b7]">
                        {row.email}
                      </td>

                      {/* 2. Name of the Startup */}
                      <td className="px-3.5 py-3 font-['Syne'] text-sm font-bold text-white">
                        {row.startup_name}
                      </td>

                      {/* 3. Category */}
                      <td className="px-3.5 py-3">
                        <span className="inline-block rounded-full border border-[#9eff1a]/35 bg-[#9eff1a]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#9eff1a]">
                          {row.category}
                        </span>
                      </td>

                      {/* 4. Founding Year */}
                      <td className="px-3.5 py-3 font-mono text-white/90">
                        {row.founding_year}
                      </td>

                      {/* 5. Startup Summary */}
                      <td className="max-w-[260px] px-3.5 py-3 text-white/85">
                        <p className="line-clamp-2 leading-relaxed">
                          {row.startup_summary}
                        </p>
                      </td>

                      {/* 6. Competitor Startups */}
                      <td className="max-w-[160px] truncate px-3.5 py-3 text-[#e4d5b7]/80">
                        {row.competitors || '—'}
                      </td>

                      {/* 7. Previous Funding */}
                      <td className="max-w-[160px] truncate px-3.5 py-3 font-medium text-[#f0d48a]">
                        {row.previous_funding}
                      </td>

                      {/* 8. Startup Website Link */}
                      <td
                        className="px-3.5 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {row.website_link ? (
                          <a
                            href={row.website_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#9eff1a] hover:underline"
                          >
                            <span>Visit</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-white/35">—</span>
                        )}
                      </td>

                      {/* 9. Pitch Deck */}
                      <td
                        className="px-3.5 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={row.pitch_deck_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={
                            row.pitch_deck_url.startsWith('data:')
                              ? row.pitch_deck_filename || 'pitch-deck'
                              : undefined
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2.5 py-1 font-mono text-[10px] text-[#f0d48a] hover:border-[#9eff1a] hover:text-[#9eff1a]"
                        >
                          <span>
                            {row.pitch_deck_type === 'file_upload'
                              ? 'Open File'
                              : 'Drive Deck'}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>

                      {/* 10. Based Out Of */}
                      <td className="px-3.5 py-3 text-white/90">
                        {row.based_out_of}
                      </td>

                      {/* Actions */}
                      <td
                        className="px-3.5 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => void handleDelete(row)}
                          title="Delete registration"
                          aria-label={`Delete ${row.startup_name}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/10 text-white/55 hover:border-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bulk Import Modal */}
      {importModalOpen && (
        <AdminImportModal
          onClose={() => setImportModalOpen(false)}
          onImported={(count) => {
            setBannerNotice(
              `Successfully validated and added ${count} startup record${
                count === 1 ? '' : 's'
              } to the live database.`
            );
            void fetchAll(true);
          }}
        />
      )}

      {/* Full Startup Dossier Drawer Modal */}
      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedRow.startup_name}
          onClick={() => setSelectedRow(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#05060a]/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#f0d48a]/35 bg-[#090d16] p-5 text-white shadow-[0_30px_90px_rgba(0,0,0,0.9)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3.5">
              <div>
                <span className="font-mono text-[10px] tracking-[0.16em] text-[#9eff1a] uppercase">
                  {selectedRow.category} · Founded {selectedRow.founding_year}
                </span>
                <h2 className="mt-0.5 font-['Syne'] text-xl font-extrabold text-white sm:text-2xl">
                  {selectedRow.startup_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                aria-label="Close startup details"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#9eff1a]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3.5 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#050811] p-3">
                <dt className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Founder Email
                </dt>
                <dd className="mt-1 font-mono text-white">{selectedRow.email}</dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#050811] p-3">
                <dt className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Based Out Of
                </dt>
                <dd className="mt-1 text-white">{selectedRow.based_out_of}</dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#050811] p-3">
                <dt className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Previous Funding
                </dt>
                <dd className="mt-1 text-white">{selectedRow.previous_funding}</dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#050811] p-3">
                <dt className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Competitor Startups
                </dt>
                <dd className="mt-1 text-white">
                  {selectedRow.competitors || 'None listed'}
                </dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#050811] p-3.5 sm:col-span-2">
                <dt className="font-mono text-[10px] text-[#f0d48a] uppercase">
                  Startup Summary
                </dt>
                <dd className="mt-1.5 leading-relaxed whitespace-pre-wrap text-white/90">
                  {selectedRow.startup_summary}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={selectedRow.pitch_deck_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#9eff1a] px-4 py-2 font-mono text-xs font-bold text-[#05060a] uppercase"
                >
                  <span>Open Pitch Deck</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                {selectedRow.website_link && (
                  <a
                    href={selectedRow.website_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 font-mono text-xs text-white"
                  >
                    <span>Startup Website</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <span className="font-mono text-[10px] text-[#e4d5b7]/60">
                Registered {new Date(selectedRow.created_at).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPortal({ onBackToSite }: AdminPortalProps) {
  return (
    <AdminAuthGate onBackToSite={onBackToSite}>
      {({ adminEmail, signOut }) => (
        <AdminDashboardView
          adminEmail={adminEmail}
          onSignOut={signOut}
          onBackToSite={onBackToSite}
        />
      )}
    </AdminAuthGate>
  );
}
