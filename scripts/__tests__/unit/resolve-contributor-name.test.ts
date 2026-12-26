import { describe, expect, it } from 'vitest';

import {
  ANONIM_DISPLAY_NAME,
  ANONIM_USER_ID,
  CSV_IMPORTER_DISPLAY_NAME,
  CSV_IMPORTER_USER_ID,
  guestContributionKey,
  resolveContributorName,
} from '../../resolve-contributor-name.ts';

describe('resolveContributorName', () => {
  it('created_by kosong → null', () => {
    expect(resolveContributorName({ createdBy: null })).toBeNull();
    expect(resolveContributorName({ createdBy: undefined })).toBeNull();
    expect(resolveContributorName({ createdBy: '   ' })).toBeNull();
  });

  it('user login pakai display_name', () => {
    expect(
      resolveContributorName({
        createdBy: '01USER00000000000000000001',
        displayName: '  Siti Aminah  ',
        username: 'siti',
      }),
    ).toBe('Siti Aminah');
  });

  it('display_name kosong → fallback username', () => {
    expect(
      resolveContributorName({
        createdBy: '01USER00000000000000000001',
        displayName: '  ',
        username: 'siti',
      }),
    ).toBe('siti');
  });

  it('user tanpa nama → null', () => {
    expect(
      resolveContributorName({
        createdBy: '01USER00000000000000000001',
        displayName: '',
        username: '',
      }),
    ).toBeNull();
  });

  it('Anonim + guest_display_name → nama tamu', () => {
    expect(
      resolveContributorName({
        createdBy: ANONIM_USER_ID,
        displayName: 'Anonim',
        username: 'anonim',
        guestDisplayName: '  Nek Aisyah  ',
      }),
    ).toBe('Nek Aisyah');
  });

  it('Anonim tanpa guest → support_name impor massal', () => {
    expect(
      resolveContributorName({
        createdBy: ANONIM_USER_ID,
        guestDisplayName: '',
        importSupportName: '  Penutur Sambas  ',
      }),
    ).toBe('Penutur Sambas');
  });

  it('Anonim tanpa nama tamu → Anonim', () => {
    expect(
      resolveContributorName({
        createdBy: ANONIM_USER_ID,
        displayName: 'Anonim',
        username: 'anonim',
      }),
    ).toBe(ANONIM_DISPLAY_NAME);
  });

  it('pengimpor CSV → Pengimpor Data CSV', () => {
    expect(
      resolveContributorName({
        createdBy: CSV_IMPORTER_USER_ID,
        displayName: 'lain',
        username: 'pengimpor_data_csv',
      }),
    ).toBe(CSV_IMPORTER_DISPLAY_NAME);
  });

  it('guestContributionKey gabung jenis + id', () => {
    expect(guestContributionKey('word', 'w1')).toBe('word:w1');
  });
});
