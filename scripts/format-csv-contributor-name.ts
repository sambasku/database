/** Nama tampilan publik untuk baris impor CSV. */
export const CSV_DATASET_DISPLAY_NAME = 'Dataset';

const SOURCE_PREFIX = /^(diambil dari|dikutip dari|sumber)\s*:?\s+/i;

/** Nama sumber yang ditulis impor kata ke kolom `notes` tanpa awalan. */
const KNOWN_SOURCE =
  /^(warga tiktok|penutur asli|dataset kamus bahasa sambas( v\d+)?|mister pangalayo\b.*)$/i;

const DATASET_SOURCE = /^dataset\b/i;

/**
 * Ambil nama sumber dari `words.notes`. Pola sama dengan pemisah catatan
 * di aplikasi: awalan "sumber"/"diambil dari"/"dikutip dari", atau nama
 * sumber yang dikenal. Baris lain = catatan, diabaikan untuk kredit.
 */
export function extractWordNotesSources(
  raw: string | null | undefined,
): string[] {
  const sources: string[] = [];
  for (const line of (raw ?? '').split('\n')) {
    const text = line.trim();
    if (text === '') continue;
    const prefix = SOURCE_PREFIX.exec(text);
    if (prefix) {
      const rest = text.slice(prefix[0].length).trim();
      if (rest !== '') sources.push(rest);
      continue;
    }
    if (KNOWN_SOURCE.test(text)) sources.push(text);
  }
  return sources;
}

/**
 * Kredit impor CSV: `Dataset`, atau `Dataset (sumber)` jika notes berisi
 * sumber selain label Dataset. Spasi di dalam kurung tetap.
 */
export function formatCsvContributorName(
  notes: string | null | undefined,
): string {
  const extra = extractWordNotesSources(notes).filter(
    (s) => !DATASET_SOURCE.test(s),
  );
  if (extra.length === 0) return CSV_DATASET_DISPLAY_NAME;
  return `${CSV_DATASET_DISPLAY_NAME} (${extra.join(', ')})`;
}
