import React, { useState, useRef } from 'react';
import {
  X,
  FileSpreadsheet,
  Link2,
  Download,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Upload,
} from 'lucide-react';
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
      aria-label="Bulk Import Startup Data"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05060a]/90 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#f0d48a]/35 bg-[#090d16] text-white shadow-[0_30px_90px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#9eff1a] uppercase">
              STRICT SCHEMA BULK INGESTION
            </p>
            <h2 className="font-['Syne'] text-lg font-extrabold text-white sm:text-xl">
              Add Data via Google Sheet, CSV, or XLSX
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#9eff1a] hover:text-[#9eff1a]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Required Exact 10 Column Specification */}
          <div className="rounded-xl border border-[#f0d48a]/25 bg-[#050811] p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[#f0d48a] uppercase">
                Required Exact Column Format (Must Match Showcasing Table 1:1)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadShowcaseTemplate('csv')}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-[#e4d5b7] hover:border-[#9eff1a] hover:text-white"
                >
                  <Download className="h-3 w-3" />
                  <span>Template .CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadShowcaseTemplate('xlsx')}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-[#e4d5b7] hover:border-[#9eff1a] hover:text-white"
                >
                  <Download className="h-3 w-3" />
                  <span>Template .XLSX</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CANONICAL_SHOWCASE_COLUMNS.map((col, idx) => (
                <span
                  key={col}
                  className="rounded-md border border-white/10 bg-[#0b101d] px-2 py-0.5 font-mono text-[10px] text-white/90"
                >
                  <strong className="text-[#9eff1a]">{idx + 1}.</strong> {col}
                </span>
              ))}
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#060911] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('file');
                setValidation(null);
                setCommitError(null);
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg py-2 font-mono text-xs transition-all ${
                mode === 'file'
                  ? 'bg-[#9eff1a] font-bold text-[#05060a]'
                  : 'text-[#e4d5b7] hover:text-white'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Upload CSV / XLSX File</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('gsheet');
                setValidation(null);
                setCommitError(null);
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg py-2 font-mono text-xs transition-all ${
                mode === 'gsheet'
                  ? 'bg-[#9eff1a] font-bold text-[#05060a]'
                  : 'text-[#e4d5b7] hover:text-white'
              }`}
            >
              <Link2 className="h-4 w-4" />
              <span>Google Sheet Link</span>
            </button>
          </div>

          {/* File Upload Input OR Google Sheet URL Form */}
          {mode === 'file' ? (
            <div className="rounded-xl border border-dashed border-[#f0d48a]/40 bg-[#050811] p-5 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFilePicked}
                className="hidden"
              />
              <Upload className="mx-auto mb-2 h-7 w-7 text-[#9eff1a]" />
              <p className="text-sm font-semibold text-white">
                {selectedFileName
                  ? `Selected: ${selectedFileName}`
                  : 'Select a .CSV or .XLSX spreadsheet to verify column format'}
              </p>
              <p className="mt-1 text-xs text-[#e4d5b7]/70">
                Rows will only be unlocked for database insertion if all 10 column
                headers match the showcasing table in exact name and order.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 cursor-pointer rounded-xl border border-[#9eff1a] bg-[#9eff1a]/15 px-4 py-2 font-mono text-xs font-semibold text-[#9eff1a] transition-colors hover:bg-[#9eff1a] hover:text-[#05060a]"
              >
                {selectedFileName ? 'Choose Another File' : 'Browse CSV / XLSX'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleValidateGoogleSheet} className="space-y-2.5">
              <label
                htmlFor="gsheet-url-input"
                className="block font-mono text-xs text-[#e4d5b7]"
              >
                Paste Shareable Google Sheet URL (&quot;Anyone with the link → Viewer&quot;)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="gsheet-url-input"
                  type="url"
                  required
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/1AbC.../edit#gid=0"
                  className="flex-1 rounded-xl border border-white/15 bg-[#050811] px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none focus:border-[#9eff1a]"
                />
                <button
                  type="submit"
                  disabled={isValidating}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#f0d48a] px-4 py-2.5 font-mono text-xs font-bold text-[#05060a] uppercase hover:bg-white disabled:opacity-60"
                >
                  {isValidating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Checking...</span>
                    </>
                  ) : (
                    <span>Verify Sheet Columns</span>
                  )}
                </button>
              </div>
            </form>
          )}

          {isValidating && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#050811] p-3 text-xs text-[#e4d5b7]">
              <Loader2 className="h-4 w-4 animate-spin text-[#9eff1a]" />
              <span>Validating spreadsheet column headers and row cells...</span>
            </div>
          )}

          {/* Validation Outcome */}
          {validation && !isValidating && (
            <div className="space-y-3">
              {validation.columnMismatchMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-400/50 bg-red-950/40 p-4 text-xs text-red-100"
                >
                  <div className="flex items-center gap-2 font-semibold text-red-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Column Format Mismatch — Data Blocked</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed">
                    {validation.columnMismatchMessage}
                  </p>
                  {validation.detectedColumns.length > 0 && (
                    <p className="mt-2 font-mono text-[11px] text-red-200/85">
                      Detected ({validation.detectedColumns.length}): [
                      {validation.detectedColumns.join(' | ')}]
                    </p>
                  )}
                </div>
              )}

              {validation.rowErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-400/50 bg-amber-950/35 p-4 text-xs text-amber-100"
                >
                  <div className="flex items-center gap-2 font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      Row Validation Issues ({validation.rowErrors.length})
                    </span>
                  </div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">
                    {validation.rowErrors.slice(0, 6).map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {validation.valid && (
                <div className="rounded-xl border border-[#9eff1a]/50 bg-[#0b1913] p-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#9eff1a]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      Exact 10-Column Format Verified —{' '}
                      {validation.parsedRows.length} Startup Record
                      {validation.parsedRows.length === 1 ? '' : 's'} Ready
                    </span>
                  </div>
                  <div className="mt-2.5 max-h-36 overflow-x-auto overflow-y-auto rounded-lg border border-white/10 bg-[#05080f]">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead className="border-b border-white/10 bg-white/5 text-[#f0d48a]">
                        <tr>
                          <th className="px-2.5 py-1.5">Startup</th>
                          <th className="px-2.5 py-1.5">Email</th>
                          <th className="px-2.5 py-1.5">Category</th>
                          <th className="px-2.5 py-1.5">Year</th>
                          <th className="px-2.5 py-1.5">Based Out Of</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-white/85">
                        {validation.parsedRows.slice(0, 8).map((row, idx) => (
                          <tr key={`${row.email}-${idx}`}>
                            <td className="px-2.5 py-1.5 font-semibold">
                              {row.startup_name}
                            </td>
                            <td className="px-2.5 py-1.5">{row.email}</td>
                            <td className="px-2.5 py-1.5">{row.category}</td>
                            <td className="px-2.5 py-1.5">{row.founding_year}</td>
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
              className="rounded-xl border border-red-400/50 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200"
            >
              {commitError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-white/15 px-4 py-2 font-mono text-xs text-[#e4d5b7] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!validation?.valid || isCommitting}
            onClick={handleCommitRows}
            className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#9eff1a] px-5 py-2 font-mono text-xs font-bold tracking-wider text-[#05060a] uppercase shadow-[0_0_20px_rgba(158,255,26,0.3)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCommitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Adding to Database...</span>
              </>
            ) : (
              <span>
                Add {validation?.valid ? validation.parsedRows.length : 0} Rows to
                Database
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
