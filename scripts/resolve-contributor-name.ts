import {
  CSV_DATASET_DISPLAY_NAME,
  formatCsvContributorName,
} from './format-csv-contributor-name.ts';

/** ID user sistem - sama dengan api/src/shared/constants (tanpa impor silang repo). */
export const ANONIM_USER_ID = '01ANONIM'.padEnd(26, '0');
export const CSV_IMPORTER_USER_ID = '01CSVIMP'.padEnd(26, '0');
export const ANONIM_DISPLAY_NAME = 'Anonim';
export const CSV_IMPORTER_DISPLAY_NAME = CSV_DATASET_DISPLAY_NAME;

export type ContributorNameInput = {
  createdBy: string | null | undefined;
  displayName?: string | null;
  username?: string | null;
  guestDisplayName?: string | null;
  importSupportName?: string | null;
  wordNotes?: string | null;
};

function trimOrNull(v: string | null | undefined): string | null {
  if (v == null) return null;
  const t = v.trim();
  return t === '' ? null : t;
}

/**
 * Nama tampilan publik untuk CC BY-SA. Tidak pernah mengembalikan user id.
 */
export function resolveContributorName(input: ContributorNameInput): string | null {
  const createdBy = trimOrNull(input.createdBy ?? null);
  if (!createdBy) return null;

  if (createdBy === ANONIM_USER_ID) {
    return (
      trimOrNull(input.guestDisplayName) ??
      trimOrNull(input.importSupportName) ??
      ANONIM_DISPLAY_NAME
    );
  }

  if (createdBy === CSV_IMPORTER_USER_ID) {
    return formatCsvContributorName(input.wordNotes);
  }

  return trimOrNull(input.displayName) ?? trimOrNull(input.username);
}

export function guestContributionKey(entityType: string, entityId: string): string {
  return `${entityType}:${entityId}`;
}
