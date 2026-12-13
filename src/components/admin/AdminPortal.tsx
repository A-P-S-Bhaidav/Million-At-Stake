import React, { useState, useEffect, useMemo, useCallback } from 'react';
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

  // Filter states
  const [showCategoryDrawer, setShowCategoryDrawer] = useState(false);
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
        setTimeout(() => setLivePulse(false), 1200);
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
    rows.forEach((r) => {
      if (r.category && !r.category.startsWith('Other')) {
        base.add(r.category);
      }
    });
    return [...Array.from(base), 'Other'];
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

  const controlClass =
    'rounded-lg border border-white/10 bg-[#06070a] px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 outline-none transition-colors focus:border-white/30';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#06070a] text-white">
      {/* Compact Studio Header */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#08090d] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBackToSite}
            className="cursor-pointer rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-400 transition-colors hover:border-white/25 hover:text-white"
          >
            Website
          </button>

          <div className="h-4 w-px bg-white/10" />

          <div className="flex items-center gap-2.5">
            <img
              src="/mas-logo.png"
              alt="MAS"
              className="hidden h-5 w-auto object-contain sm:block"
            />
            <h1 className="text-sm font-semibold tracking-[-0.01em] text-white">
              Startup Registrations
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  livePulse ? 'scale-125 bg-[#9eff1a]' : 'bg-[#9eff1a]/85'
                } transition-transform`}
              />
              <span>{isSupabaseConfigured ? 'Live' : 'Local'}</span>
              <span className="hidden tabular-nums text-zinc-500 sm:inline">
                · {lastSyncedAt.toLocaleTimeString()}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="cursor-pointer rounded-lg bg-[#9eff1a] px-3 py-1.5 text-xs font-semibold text-[#05060a] transition-colors hover:bg-[#b5ff4d]"
          >
            Import Data
          </button>

          <button
            type="button"
            onClick={() => exportShowcasedRegistrations(filteredRows, 'csv')}
            disabled={filteredRows.length === 0}
            className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-300 transition-colors hover:border-white/25 hover:text-white disabled:opacity-35"
          >
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => exportShowcasedRegistrations(filteredRows, 'xlsx')}
            disabled={filteredRows.length === 0}
            className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-300 transition-colors hover:border-white/25 hover:text-white disabled:opacity-35"
          >
            Export XLSX
          </button>

          <button
            type="button"
            onClick={() => void fetchAll(true)}
            className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:border-white/25 hover:text-white"
          >
            Refresh
          </button>

          <div className="hidden h-4 w-px bg-white/10 lg:block" />

          <span className="hidden text-xs text-zinc-500 xl:inline">
            {adminEmail}
          </span>

          <button
            type="button"
            onClick={onSignOut}
            className="cursor-pointer rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:border-red-400/40 hover:text-red-300"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="mas-thin-scroll flex flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-6">
        {bannerNotice && (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-[#9eff1a]/30 bg-[#9eff1a]/[0.06] px-3.5 py-2 text-xs text-[#9eff1a]">
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              className="cursor-pointer text-zinc-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {loadError && (
          <div
            role="alert"
            className="mb-3 rounded-lg border border-red-500/35 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200"
          >
            {loadError}
          </div>
        )}

        {/* Unified Metric Ledger & Filter Console */}
        <div className="mb-3.5 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]">
          {/* Compact 4-Metric Hairline Strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.08] border-b border-white/[0.08] sm:grid-cols-4 sm:divide-y-0">
            <div className="px-4 py-2.5">
              <span className="text-[11px] text-zinc-500">Total Applications</span>
              <div className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                {stats.total}
              </div>
            </div>
            <div className="px-4 py-2.5">
              <span className="text-[11px] text-zinc-500">Showing Filtered</span>
              <div className="mt-0.5 text-lg font-semibold tabular-nums text-[#9eff1a]">
                {filteredRows.length}
              </div>
            </div>
            <div className="px-4 py-2.5">
              <span className="text-[11px] text-zinc-500">Sectors &amp; Cities</span>
              <div className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                {stats.categoriesCount}{' '}
                <span className="text-xs font-normal text-zinc-500">
                  sectors · {stats.citiesCount} cities
                </span>
              </div>
            </div>
            <div className="px-4 py-2.5">
              <span className="text-[11px] text-zinc-500">Pitch Decks</span>
              <div className="mt-0.5 text-lg font-semibold tabular-nums text-white">
                {stats.directUploads}{' '}
                <span className="text-xs font-normal text-zinc-500">
                  files · {stats.total - stats.directUploads} links
                </span>
              </div>
            </div>
          </div>

          {/* Search & Multi-Dimensional Filter Toolbar */}
          <search className="block space-y-2.5 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="admin-global-search" className="sr-only">
                Search startups
              </label>
              <input
                id="admin-global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search startup, email, summary, funding, competitors, or city..."
                className={`${controlClass} min-w-[220px] flex-1`}
              />

              <button
                type="button"
                onClick={() => setShowCategoryDrawer((prev) => !prev)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  selectedCategories.length > 0 || showCategoryDrawer
                    ? 'border-white bg-white font-semibold text-[#05060a]'
                    : 'border-white/10 bg-[#06070a] text-zinc-300 hover:border-white/25'
                }`}
              >
                Categories
                {selectedCategories.length > 0
                  ? ` (${selectedCategories.length})`
                  : ''}
              </button>

              <input
                aria-label="Minimum founding year"
                type="number"
                placeholder="Year from"
                value={minYear}
                onChange={(e) => setMinYear(e.target.value)}
                className={`${controlClass} w-24 tabular-nums`}
              />

              <input
                aria-label="Maximum founding year"
                type="number"
                placeholder="Year to"
                value={maxYear}
                onChange={(e) => setMaxYear(e.target.value)}
                className={`${controlClass} w-22 tabular-nums`}
              />

              <input
                aria-label="Filter by location"
                type="text"
                placeholder="Location"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                className={`${controlClass} w-32`}
              />

              <select
                aria-label="Pitch deck format"
                value={deckTypeFilter}
                onChange={(e) =>
                  setDeckTypeFilter(
                    e.target.value as 'all' | 'drive_link' | 'file_upload'
                  )
                }
                className={controlClass}
              >
                <option value="all">All Decks</option>
                <option value="drive_link">Drive Link</option>
                <option value="file_upload">Uploaded File</option>
              </select>

              <select
                aria-label="Source filter"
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
                className={controlClass}
              >
                <option value="all">All Sources</option>
                <option value="web_form">Web Form</option>
                <option value="google_sheet">Google Sheet</option>
                <option value="csv_import">CSV</option>
                <option value="xlsx_import">XLSX</option>
              </select>

              <select
                aria-label="Sort order"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={controlClass}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name_asc">Name A–Z</option>
                <option value="name_desc">Name Z–A</option>
                <option value="year_desc">Year high–low</option>
                <option value="year_asc">Year low–high</option>
              </select>

              <label className="inline-flex cursor-pointer items-center gap-1.5 px-1.5 text-xs text-zinc-400 select-none hover:text-zinc-200">
                <input
                  type="checkbox"
                  checked={onlyWithWebsite}
                  onChange={(e) => setOnlyWithWebsite(e.target.checked)}
                  className="accent-white"
                />
                <span>Has website</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5 px-1.5 text-xs text-zinc-400 select-none hover:text-zinc-200">
                <input
                  type="checkbox"
                  checked={onlyWithCompetitors}
                  onChange={(e) => setOnlyWithCompetitors(e.target.checked)}
                  className="accent-white"
                />
                <span>Has competitors</span>
              </label>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="cursor-pointer rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-zinc-300 hover:border-white/35 hover:text-white"
                >
                  Clear ({activeFilterCount})
                </button>
              )}
            </div>

            {showCategoryDrawer && (
              <div className="flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2.5">
                {availableCategoryChoices.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategoryChip(cat)}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? 'border-white bg-white font-medium text-[#05060a]'
                          : 'border-white/10 bg-[#06070a] text-zinc-400 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </search>
        </div>

        {/* High-Density Studio Data Table (Exact 10 CANONICAL_SHOWCASE_COLUMNS) */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]">
          <div className="mas-thin-scroll flex-1 overflow-auto">
            <table className="w-full min-w-[1220px] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-white/[0.08] bg-[#08090d] text-[11.5px] font-medium text-zinc-400">
                <tr>
                  {CANONICAL_SHOWCASE_COLUMNS.map((header) => (
                    <th key={header} className="px-3.5 py-2.5 font-medium whitespace-nowrap">
                      {header}
                    </th>
                  ))}
                  <th className="px-3.5 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={CANONICAL_SHOWCASE_COLUMNS.length + 1}
                      className="px-4 py-14 text-center text-xs text-zinc-500"
                    >
                      Loading registrations...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={CANONICAL_SHOWCASE_COLUMNS.length + 1}
                      className="px-4 py-14 text-center text-xs text-zinc-500"
                    >
                      {rows.length === 0
                        ? 'No startup applications recorded yet.'
                        : 'No records match the current filter selection.'}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => {
                    const isSelected = selectedRow?.id === row.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedRow(row)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-white/[0.05]'
                            : 'hover:bg-white/[0.025]'
                        }`}
                      >
                        <td className="max-w-[185px] truncate px-3.5 py-2.5 text-zinc-400">
                          {row.email}
                        </td>

                        <td className="px-3.5 py-2.5 font-medium text-white">
                          {row.startup_name}
                        </td>

                        <td className="px-3.5 py-2.5">
                          <span className="inline-block rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-300">
                            {row.category}
                          </span>
                        </td>

                        <td className="px-3.5 py-2.5 font-mono tabular-nums text-zinc-300">
                          {row.founding_year}
                        </td>

                        <td className="max-w-[260px] px-3.5 py-2.5 text-zinc-400">
                          <p className="line-clamp-1">{row.startup_summary}</p>
                        </td>

                        <td className="max-w-[150px] truncate px-3.5 py-2.5 text-zinc-500">
                          {row.competitors || '—'}
                        </td>

                        <td className="max-w-[150px] truncate px-3.5 py-2.5 text-zinc-200">
                          {row.previous_funding}
                        </td>

                        <td
                          className="px-3.5 py-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {row.website_link ? (
                            <a
                              href={row.website_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-zinc-300 underline-offset-4 hover:text-white hover:underline"
                            >
                              Open
                            </a>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>

                        <td
                          className="px-3.5 py-2.5"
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
                            className="font-medium text-[#9eff1a] underline-offset-4 hover:underline"
                          >
                            {row.pitch_deck_type === 'file_upload'
                              ? 'View file'
                              : 'Drive link'}
                          </a>
                        </td>

                        <td className="px-3.5 py-2.5 text-zinc-300">
                          {row.based_out_of}
                        </td>

                        <td
                          className="px-3.5 py-2.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => void handleDelete(row)}
                            className="cursor-pointer text-[11px] text-zinc-500 transition-colors hover:text-red-400"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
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
              `Imported ${count} startup record${count === 1 ? '' : 's'}.`
            );
            void fetchAll(true);
          }}
        />
      )}

      {/* Right-Hand Studio Inspector Slide-Over Drawer */}
      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedRow.startup_name}
          onClick={() => setSelectedRow(null)}
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mas-thin-scroll flex h-full w-full max-w-lg flex-col justify-between overflow-y-auto border-l border-white/10 bg-[#0a0c10] p-6 text-white shadow-2xl"
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                  <span className="text-xs text-zinc-400">
                    {selectedRow.category} · Founded {selectedRow.founding_year}
                  </span>
                  <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-white">
                    {selectedRow.startup_name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRow(null)}
                  className="cursor-pointer rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-400 hover:border-white/25 hover:text-white"
                >
                  Close
                </button>
              </div>

              <dl className="mt-5 divide-y divide-white/[0.06] text-xs">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-500">Email</dt>
                  <dd className="text-right font-medium text-white">
                    {selectedRow.email}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-500">Based Out Of</dt>
                  <dd className="text-right text-zinc-200">
                    {selectedRow.based_out_of}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-500">Previous Funding</dt>
                  <dd className="text-right text-zinc-200">
                    {selectedRow.previous_funding}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-zinc-500">Competitors</dt>
                  <dd className="text-right text-zinc-300">
                    {selectedRow.competitors || 'None listed'}
                  </dd>
                </div>
                <div className="py-3.5">
                  <dt className="text-zinc-500">Startup Summary</dt>
                  <dd className="mt-2 leading-relaxed whitespace-pre-wrap text-zinc-200">
                    {selectedRow.startup_summary}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <div className="flex items-center gap-2">
                <a
                  href={selectedRow.pitch_deck_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-[#9eff1a] px-4 py-2 text-xs font-semibold text-[#05060a] hover:bg-[#b5ff4d]"
                >
                  Open Pitch Deck
                </a>
                {selectedRow.website_link && (
                  <a
                    href={selectedRow.website_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-zinc-200 hover:border-white/35"
                  >
                    Website
                  </a>
                )}
              </div>
              <span className="text-[11px] tabular-nums text-zinc-500">
                {new Date(selectedRow.created_at).toLocaleString()}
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
