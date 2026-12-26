import { createClient } from '@libsql/client';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { exportPublishedDataset } from '../../export-published-dataset.ts';
import {
  ANONIM_USER_ID,
  CSV_IMPORTER_USER_ID,
} from '../../resolve-contributor-name.ts';

const tempDirs: string[] = [];

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await rm(dir, { recursive: true, force: true });
  }
});

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'sambasku-export-'));
  tempDirs.push(dir);
  return dir;
}

async function seedSource(path: string) {
  const db = createClient({ url: `file:${path}` });
  await db.executeMultiple(`
    CREATE TABLE languages (
      id TEXT PRIMARY KEY, code TEXT, name TEXT, native_name TEXT,
      description TEXT, is_active INTEGER, deleted_at INTEGER
    );
    CREATE TABLE dialects (
      id TEXT PRIMARY KEY, language_id TEXT, code TEXT, name TEXT,
      description TEXT, is_active INTEGER, is_default INTEGER, deleted_at INTEGER
    );
    CREATE TABLE word_classes (
      id TEXT PRIMARY KEY, parent_id TEXT, code TEXT, name TEXT,
      alias TEXT, description TEXT, deleted_at INTEGER
    );
    CREATE TABLE categories (
      id TEXT PRIMARY KEY, parent_id TEXT, name TEXT, description TEXT, deleted_at INTEGER
    );
    CREATE TABLE users (
      id TEXT PRIMARY KEY, username TEXT, display_name TEXT, deleted_at INTEGER
    );
    CREATE TABLE words (
      id TEXT PRIMARY KEY, language_id TEXT, lemma TEXT, notes TEXT, word_type TEXT,
      usage_labels TEXT, status TEXT, is_verified INTEGER, verified_at INTEGER,
      is_corrected INTEGER, created_at INTEGER, updated_at INTEGER, deleted_at INTEGER,
      created_by TEXT, import_session_id TEXT
    );
    CREATE TABLE meanings (
      id TEXT PRIMARY KEY, word_id TEXT, word_class_id TEXT, inherited_from_meaning_id TEXT,
      definition TEXT, is_have_definition INTEGER, is_have_translation INTEGER,
      meaning_source TEXT, order_index INTEGER, notes TEXT, status TEXT,
      is_verified INTEGER, is_corrected INTEGER, deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE meaning_translations (
      id TEXT PRIMARY KEY, meaning_id TEXT, language_id TEXT, translation_text TEXT,
      translation_type TEXT, notes TEXT, deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE examples (
      id TEXT PRIMARY KEY, meaning_id TEXT, source_language_id TEXT, source_sentence TEXT,
      target_language_id TEXT, target_sentence TEXT, source_type TEXT, source_reference TEXT,
      notes TEXT, status TEXT, is_verified INTEGER, is_corrected INTEGER,
      deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE word_variants (
      id TEXT PRIMARY KEY, word_id TEXT, form TEXT, variant_type TEXT, affix_type TEXT,
      affix_value TEXT, dialect_id TEXT, notes TEXT, deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE word_categories (
      word_id TEXT, category_id TEXT, deleted_at INTEGER
    );
    CREATE TABLE lexical_relations (
      id TEXT PRIMARY KEY, source_word_id TEXT, target_word_id TEXT, relation_type TEXT,
      notes TEXT, status TEXT, is_verified INTEGER, deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE pronunciations (
      id TEXT PRIMARY KEY, word_id TEXT, dialect_id TEXT, notation TEXT, value TEXT,
      audio_url TEXT, speaker_name TEXT, notes TEXT, status TEXT, is_verified INTEGER,
      is_corrected INTEGER, deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE word_images (
      id TEXT PRIMARY KEY, word_id TEXT, url TEXT, alt_text TEXT, is_primary INTEGER,
      content_warnings TEXT, attribution TEXT, status TEXT, is_verified INTEGER,
      is_corrected INTEGER, deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE word_audios (
      id TEXT PRIMARY KEY, word_id TEXT, example_id TEXT, dialect_id TEXT, url TEXT,
      mime_type TEXT, file_size INTEGER, duration_ms INTEGER, speaker_name TEXT,
      is_primary INTEGER, status TEXT, is_verified INTEGER, is_corrected INTEGER,
      deleted_at INTEGER, created_by TEXT
    );
    CREATE TABLE contributions (
      id TEXT PRIMARY KEY, entity_type TEXT, entity_id TEXT, guest_display_name TEXT,
      deleted_at INTEGER
    );
    CREATE TABLE word_import_sessions (
      id TEXT PRIMARY KEY, support_name TEXT
    );
  `);

  await db.execute({
    sql: `INSERT INTO languages (id, code, name, is_active) VALUES (?, ?, ?, 1)`,
    args: ['lang-sbs', 'SBS', 'Sambas'],
  });
  await db.execute({
    sql: `INSERT INTO users (id, username, display_name, deleted_at) VALUES (?, ?, ?, ?)`,
    args: ['01USER00000000000000000001', 'siti', 'Siti Aminah', null],
  });
  await db.execute({
    sql: `INSERT INTO users (id, username, display_name, deleted_at) VALUES (?, ?, ?, ?)`,
    args: ['01USERDELETED0000000000001', 'lama', 'Nama Lama', 1],
  });
  await db.execute({
    sql: `INSERT INTO users (id, username, display_name) VALUES (?, ?, ?)`,
    args: [ANONIM_USER_ID, 'anonim', 'Anonim'],
  });
  await db.execute({
    sql: `INSERT INTO users (id, username, display_name) VALUES (?, ?, ?)`,
    args: [CSV_IMPORTER_USER_ID, 'pengimpor_data_csv', 'Pengimpor Data CSV'],
  });

  const words: Array<[string, string, string | null, string | null, string | null]> = [
    ['w-user', 'adat', '01USER00000000000000000001', null, null],
    ['w-deleted', 'lama', '01USERDELETED0000000000001', null, null],
    ['w-guest', 'tamu', ANONIM_USER_ID, null, null],
    ['w-anon', 'anon', ANONIM_USER_ID, null, null],
    ['w-batch', 'massal', ANONIM_USER_ID, 'sess-1', null],
    ['w-csv', 'impor', CSV_IMPORTER_USER_ID, null, null],
    [
      'w-csv-src',
      'pangalayo',
      CSV_IMPORTER_USER_ID,
      null,
      'Mister Pangalayo - Kamus Mini Bahasa Melayu Sambas',
    ],
    ['w-csv-ds', 'kamusv1', CSV_IMPORTER_USER_ID, null, 'Dataset Kamus Bahasa Sambas v1'],
    ['w-null', 'yatim', null, null, null],
    ['w-missing', 'hilang', '01USERMISSING000000000001', null, null],
    ['w-blankguest', 'kosong', ANONIM_USER_ID, null, null],
    ['w-blanksupport', 'polos', ANONIM_USER_ID, 'sess-blank', null],
  ];
  for (const [id, lemma, createdBy, sessionId, notes] of words) {
    await db.execute({
      sql: `INSERT INTO words (
        id, language_id, lemma, notes, word_type, usage_labels, status, is_verified,
        is_corrected, created_at, created_by, import_session_id
      ) VALUES (?, 'lang-sbs', ?, ?, 'word', '[]', 'published', 1, 0, 1, ?, ?)`,
      args: [id, lemma, notes, createdBy, sessionId],
    });
    await db.execute({
      sql: `INSERT INTO meanings (
        id, word_id, definition, is_have_definition, is_have_translation,
        meaning_source, order_index, status, is_verified, is_corrected, created_by
      ) VALUES (?, ?, 'arti', 1, 1, 'manual', 0, 'published', 1, 0, ?)`,
      args: [`m-${id}`, id, createdBy],
    });
  }

  await db.execute({
    sql: `INSERT INTO contributions (id, entity_type, entity_id, guest_display_name)
          VALUES ('c1', 'word', 'w-guest', 'Nek Aisyah')`,
  });
  await db.execute({
    sql: `INSERT INTO contributions (id, entity_type, entity_id, guest_display_name)
          VALUES ('c2', 'word', 'w-blankguest', '   ')`,
  });
  await db.execute({
    sql: `INSERT INTO word_import_sessions (id, support_name) VALUES ('sess-1', 'Penutur Sambas')`,
  });
  await db.execute({
    sql: `INSERT INTO word_import_sessions (id, support_name) VALUES ('sess-blank', '  ')`,
  });

  db.close();
}

describe('exportPublishedDataset contributor_name', () => {
  it('tulis nama tampilan per lemma tanpa kolom created_by', async () => {
    const dir = await tempDir();
    const sourcePath = join(dir, 'source.sqlite');
    await seedSource(sourcePath);

    const source = createClient({ url: `file:${sourcePath}` });
    const artifacts = await exportPublishedDataset({
      source,
      outDir: join(dir, 'out'),
      releaseVersion: 1,
      channel: 'staging',
    });
    source.close();

    const pub = createClient({ url: `file:${artifacts.sqlitePath}` });
    const cols = await pub.execute(`PRAGMA table_info(words)`);
    const colNames = cols.rows.map((r) => String(r.name ?? r[1]));
    expect(colNames).toContain('contributor_name');
    expect(colNames).not.toContain('created_by');

    const rows = await pub.execute(
      `SELECT lemma, contributor_name FROM words ORDER BY lemma`,
    );
    const byLemma = Object.fromEntries(
      rows.rows.map((r) => [String(r.lemma), r.contributor_name ?? null]),
    );
    expect(byLemma).toEqual({
      adat: 'Siti Aminah',
      anon: 'Anonim',
      hilang: null,
      impor: 'Dataset',
      kamusv1: 'Dataset',
      kosong: 'Anonim',
      lama: 'Nama Lama',
      pangalayo: 'Dataset (Mister Pangalayo - Kamus Mini Bahasa Melayu Sambas)',
      polos: 'Anonim',
      massal: 'Penutur Sambas',
      tamu: 'Nek Aisyah',
      yatim: null,
    });

    const meaning = await pub.execute(
      `SELECT contributor_name FROM meanings WHERE word_id = 'w-user'`,
    );
    expect(meaning.rows[0]?.contributor_name).toBe('Siti Aminah');

    const csvMeaning = await pub.execute(
      `SELECT contributor_name FROM meanings WHERE word_id = 'w-csv-src'`,
    );
    expect(csvMeaning.rows[0]?.contributor_name).toBe(
      'Dataset (Mister Pangalayo - Kamus Mini Bahasa Melayu Sambas)',
    );

    const tables = await pub.execute(
      `SELECT name FROM sqlite_master WHERE type = 'table'`,
    );
    const tableNames = tables.rows.map((r) => String(r.name));
    expect(tableNames).not.toContain('users');
    expect(tableNames).not.toContain('contributions');
    pub.close();
  });

  it('0 kata published tetap artifact valid', async () => {
    const dir = await tempDir();
    const sourcePath = join(dir, 'source.sqlite');
    const db = createClient({ url: `file:${sourcePath}` });
    await db.executeMultiple(`
      CREATE TABLE languages (
        id TEXT PRIMARY KEY, code TEXT, name TEXT, native_name TEXT,
        description TEXT, is_active INTEGER, deleted_at INTEGER
      );
      CREATE TABLE dialects (
        id TEXT PRIMARY KEY, language_id TEXT, code TEXT, name TEXT,
        description TEXT, is_active INTEGER, is_default INTEGER, deleted_at INTEGER
      );
      CREATE TABLE word_classes (
        id TEXT PRIMARY KEY, parent_id TEXT, code TEXT, name TEXT,
        alias TEXT, description TEXT, deleted_at INTEGER
      );
      CREATE TABLE categories (
        id TEXT PRIMARY KEY, parent_id TEXT, name TEXT, description TEXT, deleted_at INTEGER
      );
      CREATE TABLE users (
        id TEXT PRIMARY KEY, username TEXT, display_name TEXT, deleted_at INTEGER
      );
      CREATE TABLE words (
        id TEXT PRIMARY KEY, language_id TEXT, lemma TEXT, notes TEXT, word_type TEXT,
        usage_labels TEXT, status TEXT, is_verified INTEGER, verified_at INTEGER,
        is_corrected INTEGER, created_at INTEGER, updated_at INTEGER, deleted_at INTEGER,
        created_by TEXT, import_session_id TEXT
      );
      CREATE TABLE contributions (
        id TEXT PRIMARY KEY, entity_type TEXT, entity_id TEXT, guest_display_name TEXT,
        deleted_at INTEGER
      );
      CREATE TABLE word_import_sessions (
        id TEXT PRIMARY KEY, support_name TEXT
      );
    `);
    db.close();

    const source = createClient({ url: `file:${sourcePath}` });
    const artifacts = await exportPublishedDataset({
      source,
      outDir: join(dir, 'out'),
      releaseVersion: 2,
    });
    source.close();
    expect(artifacts.wordCount).toBe(0);
  });
});
