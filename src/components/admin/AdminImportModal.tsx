import React, { useState, useRef } from 'react';
import { CANONICAL_SHOWCASE_COLUMNS } from '../../types/registration.ts';
import {
  parseAndValidateUploadedFile,
  fetchAndValidateGoogleSheet,
  downloadShowcaseTemplate,
  type BulkImportValidationResult,
} from '../../lib/bulkImportValidator.ts';
import { bulkCreateRegistrations } from '../../lib/registrationsRepo.ts';

interface AdminImportModalProps {
  onClose: () => void;
  onImported: (addedCount: number) => void;
}

export default function AdminImportModal({
  onClose,
  onImported,
}: AdminImportModalProps) {
  const [mode, setMode] = useState<'file' | 'gsheet'>('file');
  const [sheetUrl, setSheetUrl] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [validation, setValidation] = useState<BulkImportValidationResult | null>(
    null
  );
  const [commitError, setCommitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setCommitError(null);
    setIsValidating(true);
    try {
      const result = await parseAndValidateUploadedFile(file);
      setValidation(result);
    } catch (err) {
      setValidation({
        valid: false,
        expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
        detectedColumns: [],
        columnMismatchMessage:
          err instanceof Error ? err.message : 'Failed to parse file.',
        rowErrors: [],
        parsedRows: [],
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleValidateGoogleSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommitError(null);
    setIsValidating(true);
    try {
      const result = await fetchAndValidateGoogleSheet(sheetUrl);
      setValidation(result);
    } catch (err) {
      setValidation({
        valid: false,
        expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
        detectedColumns: [],
        columnMismatchMessage:
          err instanceof Error ? err.message : 'Failed to read Google Sheet.',
        rowErrors: [],
        parsedRows: [],
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleCommitRows = async () => {
    if (!validation || !validation.valid || validation.parsedRows.length === 0) {
      return;
    }

    setCommitError(null);
    setIsCommitting(true);
    try {
      const created = await bulkCreateRegistrations(validation.parsedRows);
      onImported(created.length);
      onClose();
    } catch (err) {
      setCommitError(
        err instanceof Error ? err.message : 'Bulk database insert failed.'
      );
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import registrations"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0a0c10] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em] text-white">
              Import Registrations
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Columns must match the 10 table headers in exact name and order.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-400 hover:border-white/25 hover:text-white"
          >
            Close
          </button>
        </div>

        {/* Body */}
        <div className="mas-thin-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {/* Source Switcher */}
          <div className="flex rounded-lg border border-white/10 bg-[#06070a] p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('file');
                setValidation(null);
                setCommitError(null);
              }}
              className={`flex-1 cursor-pointer rounded-md py-1.5 text-xs transition-colors ${
                mode === 'file'
                  ? 'bg-white font-semibold text-[#05060a]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              CSV or Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('gsheet');
                setValidation(null);
                setCommitError(null);
              }}
              className={`flex-1 cursor-pointer rounded-md py-1.5 text-xs transition-colors ${
                mode === 'gsheet'
                  ? 'bg-white font-semibold text-[#05060a]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Google Sheet URL
            </button>
          </div>

          {mode === 'file' ? (
            <div className="rounded-lg border border-dashed border-white/15 bg-[#06070a] p-5 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFilePicked}
                className="hidden"
              />
              <p className="text-sm font-medium text-white">
                {selectedFileName
                  ? selectedFileName
                  : 'Choose a .csv or .xlsx spreadsheet'}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Data is validated against all 10 required columns before insertion.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 cursor-pointer rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/35"
              >
                {selectedFileName ? 'Replace File' : 'Browse File'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleValidateGoogleSheet} className="space-y-2">
              <label
                htmlFor="gsheet-url-input"
                className="block text-xs font-medium text-zinc-300"
              >
                Google Sheet URL (set sharing to &ldquo;Anyone with the link — Viewer&rdquo;)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="gsheet-url-input"
                  type="url"
                  required
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 rounded-lg border border-white/10 bg-[#06070a] px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-white/35"
                />
                <button
                  type="submit"
                  disabled={isValidating}
                  className="cursor-pointer rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50"
                >
                  {isValidating ? 'Checking...' : 'Validate Sheet'}
                </button>
              </div>
            </form>
          )}

          {/* Required Column Specification & Template Downloads */}
          <div className="rounded-lg border border-white/[0.08] bg-[#06070a] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300">
                Required Column Order (10 columns)
              </span>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => downloadShowcaseTemplate('csv')}
                  className="cursor-pointer text-zinc-400 underline-offset-4 hover:text-white hover:underline"
                >
                  Download CSV template
                </button>
                <button
                  type="button"
                  onClick={() => downloadShowcaseTemplate('xlsx')}
                  className="cursor-pointer text-zinc-400 underline-offset-4 hover:text-white hover:underline"
                >
                  Download XLSX template
                </button>
              </div>
            </div>
            <p className="mt-2 font-mono text-[11px] leading-relaxed text-zinc-500">
              {CANONICAL_SHOWCASE_COLUMNS.join('  |  ')}
            </p>
          </div>

          {isValidating && (
            <p className="text-xs text-zinc-400">
              Validating column headers and row entries...
            </p>
          )}

          {/* Validation Output */}
          {validation && !isValidating && (
            <div className="space-y-3">
              {validation.columnMismatchMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/35 bg-red-950/30 p-3.5 text-xs text-red-200"
                >
                  <p className="font-medium text-red-300">
                    Column mismatch — import blocked
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {validation.columnMismatchMessage}
                  </p>
                  {validation.detectedColumns.length > 0 && (
                    <p className="mt-2 font-mono text-[11px] text-red-200/75">
                      Found ({validation.detectedColumns.length}):{' '}
                      {validation.detectedColumns.join(' | ')}
                    </p>
                  )}
                </div>
              )}

              {validation.rowErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-500/35 bg-amber-950/25 p-3.5 text-xs text-amber-200"
                >
                  <p className="font-medium text-amber-300">
                    Row validation errors ({validation.rowErrors.length})
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {validation.rowErrors.slice(0, 6).map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {validation.valid && (
                <div className="rounded-lg border border-[#9eff1a]/30 bg-[#9eff1a]/[0.04] p-3.5 text-xs">
                  <p className="font-medium text-[#9eff1a]">
                    Schema verified — {validation.parsedRows.length} row
                    {validation.parsedRows.length === 1 ? '' : 's'} ready to import
                  </p>
                  <div className="mas-thin-scroll mt-2.5 max-h-36 overflow-auto rounded border border-white/[0.08] bg-[#06070a]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-white/[0.08] bg-[#0a0c10] text-zinc-400">
                        <tr>
                          <th className="px-2.5 py-1.5 font-medium">Startup</th>
                          <th className="px-2.5 py-1.5 font-medium">Email</th>
                          <th className="px-2.5 py-1.5 font-medium">Category</th>
                          <th className="px-2.5 py-1.5 font-medium">Year</th>
                          <th className="px-2.5 py-1.5 font-medium">Location</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                        {validation.parsedRows.slice(0, 8).map((row, idx) => (
                          <tr key={`${row.email}-${idx}`}>
                            <td className="px-2.5 py-1.5 font-medium text-white">
                              {row.startup_name}
                            </td>
                            <td className="px-2.5 py-1.5">{row.email}</td>
                            <td className="px-2.5 py-1.5">{row.category}</td>
                            <td className="px-2.5 py-1.5 tabular-nums">
                              {row.founding_year}
                            </td>
                            <td className="px-2.5 py-1.5">{row.based_out_of}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {commitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/35 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200"
            >
              {commitError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] bg-[#08090d] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-white/10 px-3.5 py-1.5 text-xs text-zinc-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!validation?.valid || isCommitting}
            onClick={handleCommitRows}
            className="cursor-pointer rounded-lg bg-[#9eff1a] px-4 py-1.5 text-xs font-semibold text-[#05060a] transition-colors hover:bg-[#b5ff4d] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCommitting
              ? 'Importing...'
              : `Import ${validation?.valid ? validation.parsedRows.length : 0} Rows`}
          </button>
        </div>
      </div>
    </div>
  );
}
