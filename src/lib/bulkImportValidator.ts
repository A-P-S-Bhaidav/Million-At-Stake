import * as XLSX from 'xlsx';
import {
  CANONICAL_SHOWCASE_COLUMNS,
  type NewStartupRegistrationInput,
  type RegistrationSource,
  type StartupRegistration,
} from '../types/registration.ts';

export interface BulkImportValidationResult {
  valid: boolean;
  expectedColumns: readonly string[];
  detectedColumns: string[];
  columnMismatchMessage?: string;
  rowErrors: string[];
  parsedRows: NewStartupRegistrationInput[];
}

function stripTrailingEmptyHeaders(rawRow: unknown[]): string[] {
  const cells = rawRow.map((cell) =>
    String(cell ?? '')
      .replace(/^\uFEFF/, '')
      .trim()
  );
  let lastNonEmpty = cells.length - 1;
  while (lastNonEmpty >= 0 && cells[lastNonEmpty] === '') {
    lastNonEmpty--;
  }
  return cells.slice(0, lastNonEmpty + 1);
}

export function validateWorkbookMatrix(
  matrix: unknown[][],
  source: RegistrationSource
): BulkImportValidationResult {
  const expected = CANONICAL_SHOWCASE_COLUMNS;

  if (!matrix || matrix.length === 0) {
    return {
      valid: false,
      expectedColumns: expected,
      detectedColumns: [],
      columnMismatchMessage:
        'The uploaded sheet is empty. It must start with the exact 10 showcasing column headers.',
      rowErrors: [],
      parsedRows: [],
    };
  }

  const detectedColumns = stripTrailingEmptyHeaders(matrix[0] ?? []);

  // STRICT EXACT COLUMN FORMAT CHECK (exact count, exact order, exact header names)
  const diffs: string[] = [];
  if (detectedColumns.length !== expected.length) {
    diffs.push(
      `Column count mismatch: expected ${expected.length} columns, but found ${detectedColumns.length}.`
    );
  }

  const maxLen = Math.max(expected.length, detectedColumns.length);
  for (let i = 0; i < maxLen; i++) {
    const exp = expected[i];
    const got = detectedColumns[i];
    if (exp !== got) {
      diffs.push(
        `Column ${i + 1}: expected "${exp ?? '(none)'}", found "${got ?? '(missing)'}".`
      );
    }
  }

  if (diffs.length > 0) {
    return {
      valid: false,
      expectedColumns: expected,
      detectedColumns,
      columnMismatchMessage: `Import rejected — column format must match the showcasing table headers exactly. ${diffs
        .slice(0, 4)
        .join(' ')}`,
      rowErrors: [],
      parsedRows: [],
    };
  }

  const rowErrors: string[] = [];
  const parsedRows: NewStartupRegistrationInput[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const rawCells = matrix[r] ?? [];
    const values = expected.map((_, colIdx) => String(rawCells[colIdx] ?? '').trim());

    // Skip completely empty rows
    if (values.every((val) => val === '')) {
      continue;
    }

    const [
      email,
      startupName,
      category,
      foundingYearStr,
      startupSummary,
      competitors,
      previousFunding,
      websiteLink,
      pitchDeck,
      basedOutOf,
    ] = values;

    const excelRowNumber = r + 1;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      rowErrors.push(`Row ${excelRowNumber}: Invalid or missing required "Email".`);
    }
    if (!startupName) {
      rowErrors.push(
        `Row ${excelRowNumber}: Missing required "Name of the Startup".`
      );
    }
    if (!category) {
      rowErrors.push(`Row ${excelRowNumber}: Missing required "Category".`);
    }

    const yearNum = Number(foundingYearStr);
    if (
      !foundingYearStr ||
      !Number.isInteger(yearNum) ||
      yearNum < 1950 ||
      yearNum > new Date().getFullYear() + 1
    ) {
      rowErrors.push(
        `Row ${excelRowNumber}: "Founding Year" must be a valid 4-digit year.`
      );
    }

    if (!startupSummary) {
      rowErrors.push(`Row ${excelRowNumber}: Missing required "Startup Summary".`);
    }
    if (!previousFunding) {
      rowErrors.push(`Row ${excelRowNumber}: Missing required "Previous Funding".`);
    }
    if (!pitchDeck) {
      rowErrors.push(`Row ${excelRowNumber}: Missing required "Pitch Deck" link/URL.`);
    }
    if (!basedOutOf) {
      rowErrors.push(`Row ${excelRowNumber}: Missing required "Based Out Of".`);
    }

    parsedRows.push({
      email,
      startup_name: startupName,
      category,
      founding_year: Number.isFinite(yearNum) ? yearNum : new Date().getFullYear(),
      startup_summary: startupSummary,
      competitors,
      previous_funding: previousFunding,
      website_link: websiteLink,
      pitch_deck_type: 'drive_link',
      pitch_deck_url: pitchDeck,
      pitch_deck_filename: 'Imported Deck Link',
      based_out_of: basedOutOf,
      source,
    });
  }

  if (parsedRows.length === 0 && rowErrors.length === 0) {
    rowErrors.push('No startup data rows found below the header row.');
  }

  return {
    valid: rowErrors.length === 0 && parsedRows.length > 0,
    expectedColumns: expected,
    detectedColumns,
    rowErrors,
    parsedRows: rowErrors.length === 0 ? parsedRows : [],
  };
}

export async function parseAndValidateUploadedFile(
  file: File
): Promise<BulkImportValidationResult> {
  const lower = file.name.toLowerCase();
  const isCsv = lower.endsWith('.csv');
  const isExcel = lower.endsWith('.xlsx') || lower.endsWith('.xls');

  if (!isCsv && !isExcel) {
    return {
      valid: false,
      expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
      detectedColumns: [],
      columnMismatchMessage:
        'Unsupported file type. Upload a .csv, .xlsx, or .xls file.',
      rowErrors: [],
      parsedRows: [],
    };
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = firstSheetName ? workbook.Sheets[firstSheetName] : undefined;

  if (!sheet) {
    return {
      valid: false,
      expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
      detectedColumns: [],
      columnMismatchMessage: 'Could not read any worksheet from the uploaded file.',
      rowErrors: [],
      parsedRows: [],
    };
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  return validateWorkbookMatrix(matrix, isCsv ? 'csv_import' : 'xlsx_import');
}

export function buildGoogleSheetCsvExportUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Already a direct export/pub CSV link
  if (
    trimmed.includes('docs.google.com/spreadsheets') &&
    (trimmed.includes('format=csv') || trimmed.includes('output=csv'))
  ) {
    return trimmed;
  }

  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) return null;

  const sheetId = idMatch[1];
  const gidMatch = trimmed.match(/[?&#]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';

  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
}

export async function fetchAndValidateGoogleSheet(
  sheetUrl: string
): Promise<BulkImportValidationResult> {
  const csvUrl = buildGoogleSheetCsvExportUrl(sheetUrl);
  if (!csvUrl) {
    return {
      valid: false,
      expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
      detectedColumns: [],
      columnMismatchMessage:
        'Invalid Google Sheet URL. Paste a link like https://docs.google.com/spreadsheets/d/<SHEET_ID>/edit',
      rowErrors: [],
      parsedRows: [],
    };
  }

  let response: Response;
  try {
    response = await fetch(csvUrl);
  } catch {
    return {
      valid: false,
      expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
      detectedColumns: [],
      columnMismatchMessage:
        'Could not reach Google Sheets. Verify that the sheet sharing is set to "Anyone with the link can view" (or File -> Share -> Publish to web).',
      rowErrors: [],
      parsedRows: [],
    };
  }

  if (!response.ok) {
    return {
      valid: false,
      expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
      detectedColumns: [],
      columnMismatchMessage: `Google Sheets returned HTTP ${response.status}. Make sure the sheet is shared as "Anyone with the link -> Viewer".`,
      rowErrors: [],
      parsedRows: [],
    };
  }

  const csvText = await response.text();
  if (csvText.trim().startsWith('<!DOCTYPE html') || csvText.includes('<html')) {
    return {
      valid: false,
      expectedColumns: CANONICAL_SHOWCASE_COLUMNS,
      detectedColumns: [],
      columnMismatchMessage:
        'This Google Sheet is private (sign-in wall detected). Set General Access to "Anyone with the link -> Viewer" and try again.',
      rowErrors: [],
      parsedRows: [],
    };
  }

  const workbook = XLSX.read(csvText, { type: 'string' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  return validateWorkbookMatrix(matrix, 'google_sheet');
}

export function downloadShowcaseTemplate(format: 'csv' | 'xlsx') {
  const sampleRow = [
    'founder@acmebio.in',
    'Acme BioLabs Pvt. Ltd.',
    'Agri Tech, Bio Tech & Energy',
    '2024',
    'Developing biodegradable bio-polymers from agricultural residue with 3 pilot B2B contracts.',
    'BioGreen, EcoPack India',
    '₹20 Lakhs Seed Grant',
    'https://acmebio.in',
    'https://drive.google.com/file/d/example-pitch-deck/view',
    'Bengaluru, Karnataka',
  ];

  const aoa = [[...CANONICAL_SHOWCASE_COLUMNS], sampleRow];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'MAS_Registrations');

  if (format === 'csv') {
    XLSX.writeFile(wb, 'MAS_2027_Import_Template.csv', { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, 'MAS_2027_Import_Template.xlsx', { bookType: 'xlsx' });
  }
}

export function exportShowcasedRegistrations(
  rows: StartupRegistration[],
  format: 'csv' | 'xlsx'
) {
  const dataRows = rows.map((r) => [
    r.email,
    r.startup_name,
    r.category,
    String(r.founding_year),
    r.startup_summary,
    r.competitors || '',
    r.previous_funding,
    r.website_link || '',
    r.pitch_deck_url,
    r.based_out_of,
  ]);

  const aoa = [[...CANONICAL_SHOWCASE_COLUMNS], ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'MAS_Registrations');

  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    XLSX.writeFile(wb, `MAS_Registrations_${stamp}.csv`, { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, `MAS_Registrations_${stamp}.xlsx`, { bookType: 'xlsx' });
  }
}
