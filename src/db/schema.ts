import type { SQLiteDatabase } from 'expo-sqlite';

import { runMigrations } from './migrate';

const migrations = [
  async (db: SQLiteDatabase) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS word_progress (
        word_id TEXT PRIMARY KEY NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('new', 'learning', 'learned')),
        level INTEGER NOT NULL DEFAULT 0 CHECK (level >= 0),
        review_count INTEGER NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        wrong_count INTEGER NOT NULL DEFAULT 0,
        last_reviewed_at TEXT,
        next_review TEXT,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        favorited_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_wp_next ON word_progress(next_review);
      CREATE TABLE IF NOT EXISTS quiz_results (
        id TEXT PRIMARY KEY NOT NULL,
        mode TEXT NOT NULL,
        category_id TEXT,
        total INTEGER NOT NULL CHECK (total > 0),
        correct INTEGER NOT NULL CHECK (correct >= 0),
        created_at TEXT NOT NULL,
        date TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS quiz_answers (
        id TEXT PRIMARY KEY NOT NULL,
        result_id TEXT NOT NULL REFERENCES quiz_results(id) ON DELETE CASCADE,
        word_id TEXT NOT NULL,
        is_correct INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_qa_result ON quiz_answers(result_id);
      CREATE TABLE IF NOT EXISTS daily_activity (
        date TEXT PRIMARY KEY NOT NULL,
        reviewed INTEGER NOT NULL DEFAULT 0,
        learned INTEGER NOT NULL DEFAULT 0,
        quiz_answered INTEGER NOT NULL DEFAULT 0
      );
    `);
  },
];

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await runMigrations(db, migrations);
}
