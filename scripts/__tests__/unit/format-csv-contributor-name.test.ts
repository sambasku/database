import { describe, expect, it } from 'vitest';

import {
  CSV_DATASET_DISPLAY_NAME,
  formatCsvContributorName,
} from '../../format-csv-contributor-name.ts';

describe('formatCsvContributorName', () => {
  it('notes kosong → Dataset', () => {
    expect(formatCsvContributorName(null)).toBe(CSV_DATASET_DISPLAY_NAME);
    expect(formatCsvContributorName(undefined)).toBe(CSV_DATASET_DISPLAY_NAME);
    expect(formatCsvContributorName('')).toBe(CSV_DATASET_DISPLAY_NAME);
    expect(formatCsvContributorName('   ')).toBe(CSV_DATASET_DISPLAY_NAME);
  });

  it('notes Dataset v1 / V1 → Dataset', () => {
    expect(formatCsvContributorName('Dataset Kamus Bahasa Sambas v1')).toBe(
      'Dataset',
    );
    expect(formatCsvContributorName('Dataset Kamus Bahasa Sambas V1')).toBe(
      'Dataset',
    );
  });

  it('sumber Pangalayo → Dataset (sumber) dengan spasi utuh', () => {
    expect(
      formatCsvContributorName(
        'Mister Pangalayo - Kamus Mini Bahasa Melayu Sambas',
      ),
    ).toBe('Dataset (Mister Pangalayo - Kamus Mini Bahasa Melayu Sambas)');
  });

  it('sumber Warga Tiktok → Dataset (Warga Tiktok)', () => {
    expect(formatCsvContributorName('Warga Tiktok')).toBe(
      'Dataset (Warga Tiktok)',
    );
  });

  it('awalan Diambil dari / sumber dibuang sebelum masuk kurung', () => {
    expect(
      formatCsvContributorName('Diambil dari: WikiTutur 2.0 - Melayu Sambas'),
    ).toBe('Dataset (WikiTutur 2.0 - Melayu Sambas)');
    expect(formatCsvContributorName('sumber : mister pangalayo')).toBe(
      'Dataset (mister pangalayo)',
    );
    expect(
      formatCsvContributorName('Dikutip dari "Blog Urang Sambas"'),
    ).toBe('Dataset ("Blog Urang Sambas")');
  });

  it('catatan penjelasan → Dataset', () => {
    expect(formatCsvContributorName("Berasal dari kata ampa'")).toBe('Dataset');
    expect(formatCsvContributorName('sombong')).toBe('Dataset');
  });

  it('sumber + catatan di baris berbeda → hanya sumber masuk kurung', () => {
    expect(
      formatCsvContributorName('Warga Tiktok\nDipakai di pesisir.'),
    ).toBe('Dataset (Warga Tiktok)');
  });

  it('Dataset + sumber lain → hanya sumber lain di dalam kurung', () => {
    expect(
      formatCsvContributorName('Dataset,\nsumber : mister pangalayo'),
    ).toBe('Dataset (mister pangalayo)');
  });
});
