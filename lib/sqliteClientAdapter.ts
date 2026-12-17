import crypto from 'node:crypto';
import { getSqliteDb, hashPassword } from './sqliteDb.ts';
import type { SessionPayload } from '@/lib/sessionToken';

const JSON_COLUMNS = new Set([
  'metadata',
  'content',
  'choices',
  'correct_answer',
  'response',
  'payload',
  'skills',
  'user_metadata'
]);

const BOOLEAN_COLUMNS = new Set([
  'published',
  'completed',
  'pinned',
  'bookmarked',
  'is_published',
  'submitted_for_grade'
]);

const TABLES_WITHOUT_CREATED_AT = new Set(['lesson_notes', 'attendance_records']);

const TABLES_WITH_UPDATED_AT = new Set([
  'institutions',
  'profiles',
  'courses',
  'modules',
  'lessons',
  'enrollments',
  'progress_tracking',
  'assessments',
  'questions',
  'attempts',
  'answers',
  'lesson_notes',
  'vr_worlds',
  'custom_3d_models'
]);

function serializeValue(col: string, val: unknown): unknown {
  if (val === undefined || val === null) return null;
  if (BOOLEAN_COLUMNS.has(col)) return val ? 1 : 0;
  if (JSON_COLUMNS.has(col)) {
    return typeof val === 'string' ? val : JSON.stringify(val);
  }
  if (typeof val === 'object') return JSON.stringify(val);
  return val;
}

function deserializeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(row)) {
    if (val === null || val === undefined) {
      out[key] = val;
      continue;
    }
    if (BOOLEAN_COLUMNS.has(key)) {
      out[key] = Boolean(val);
      continue;
    }
    if (JSON_COLUMNS.has(key) && typeof val === 'string') {
      try {
        out[key] = JSON.parse(val);
      } catch {
        out[key] = val;
      }
      continue;
    }
    out[key] = val;
  }
  return out;
}

function sanitizeIdentifier(name: string): string {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Invalid SQL identifier: ${name}`);
  }
  return name;
}

type QueryResult<T = unknown> = {
  data: T | null;
  error: { message: string } | null;
  count?: number | null;
};

class SqliteQueryBuilder implements PromiseLike<QueryResult<unknown>> {
  private table: string;
  private mode: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private selectCols = '*';
  private countExact = false;
  private headOnly = false;
  private wantReturnSelect = false;
  private insertRows: Record<string, unknown>[] = [];
  private updateValues: Record<string, unknown> = {};
  private filters: Array<{ type: 'eq' | 'contains'; col: string; val: unknown }> = [];
  private orderBy: { col: string; ascending: boolean } | null = null;
  private limitVal: number | null = null;
  private singleMode: 'none' | 'single' | 'maybeSingle' = 'none';

  constructor(table: string) {
    this.table = sanitizeIdentifier(table);
  }

  select(columns = '*', options?: { count?: 'exact'; head?: boolean }) {
    if (this.mode === 'insert' || this.mode === 'update') {
      this.wantReturnSelect = true;
      this.selectCols = columns;
      return this;
    }
    this.mode = 'select';
    this.selectCols = columns;
    if (options?.count === 'exact') this.countExact = true;
    if (options?.head) this.headOnly = true;
    return this;
  }

  insert(rows: Record<string, unknown> | Record<string, unknown>[]) {
    this.mode = 'insert';
    this.insertRows = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  update(values: Record<string, unknown>) {
    this.mode = 'update';
    this.updateValues = values;
    return this;
  }

  delete() {
    this.mode = 'delete';
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push({ type: 'eq', col: sanitizeIdentifier(col), val });
    return this;
  }

  contains(col: string, val: Record<string, unknown>) {
    this.filters.push({ type: 'contains', col: sanitizeIdentifier(col), val });
    return this;
  }

  order(col: string, options?: { ascending?: boolean }) {
    this.orderBy = { col: sanitizeIdentifier(col), ascending: options?.ascending ?? true };
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle';
    return this;
  }

  private buildWhereClause(): { sql: string; params: unknown[]; postContains: Array<{ col: string; val: Record<string, unknown> }> } {
    const clauses: string[] = [];
    const params: unknown[] = [];
    const postContains: Array<{ col: string; val: Record<string, unknown> }> = [];

    for (const f of this.filters) {
      if (f.type === 'eq') {
        if (f.val === null) {
          clauses.push(`${f.col} IS NULL`);
        } else {
          clauses.push(`${f.col} = ?`);
          params.push(serializeValue(f.col, f.val));
        }
      } else if (f.type === 'contains') {
        postContains.push({ col: f.col, val: f.val as Record<string, unknown> });
      }
    }

    return {
      sql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
      params,
      postContains
    };
  }

  private formatColumns(): string {
    if (!this.selectCols || this.selectCols.trim() === '*') return '*';
    return this.selectCols
      .split(',')
      .map((c) => sanitizeIdentifier(c.trim()))
      .join(', ');
  }

  private execute(): QueryResult<unknown> {
    try {
      const db = getSqliteDb();
      const now = new Date().toISOString();

      if (this.mode === 'insert') {
        const inserted: Record<string, unknown>[] = [];
        for (const rawRow of this.insertRows) {
          const row: Record<string, unknown> = { ...rawRow };
          if (!row.id) row.id = crypto.randomUUID();
          if (!TABLES_WITHOUT_CREATED_AT.has(this.table) && !row.created_at) row.created_at = now;
          if (TABLES_WITH_UPDATED_AT.has(this.table) && !row.updated_at) {
            row.updated_at = now;
          }

          const cols = Object.keys(row).map(sanitizeIdentifier);
          const placeholders = cols.map(() => '?').join(', ');
          const values = cols.map((c) => serializeValue(c, row[c]));

          db.prepare(
            `INSERT INTO ${this.table} (${cols.join(', ')}) VALUES (${placeholders})`
          ).run(...(values as never[]));

          const fetched = db.prepare(`SELECT * FROM ${this.table} WHERE id = ?`).get(row.id as string) as
            | Record<string, unknown>
            | undefined;
          if (fetched) {
            inserted.push(deserializeRow(fetched));
          }
        }

        if (this.singleMode === 'single' || this.singleMode === 'maybeSingle') {
          const item = inserted[0] ?? null;
          if (this.singleMode === 'single' && !item) {
            return { data: null, error: { message: 'Row not found after insert.' } };
          }
          return { data: item, error: null };
        }
        return { data: this.wantReturnSelect ? inserted : inserted, error: null };
      }

      if (this.mode === 'update') {
        const { sql: whereSql, params: whereParams, postContains } = this.buildWhereClause();
        const updates: Record<string, unknown> = { ...this.updateValues };
        if (TABLES_WITH_UPDATED_AT.has(this.table) && !updates.updated_at) {
          updates.updated_at = now;
        }
        const cols = Object.keys(updates).map(sanitizeIdentifier);
        const setSql = cols.map((c) => `${c} = ?`).join(', ');
        const setParams = cols.map((c) => serializeValue(c, updates[c]));

        // Determine matching row IDs first so `.contains()` filters and post-update `.select()` work reliably
        let matchedIds: string[] | null = null;
        if (postContains.length > 0 || this.wantReturnSelect) {
          const preCols =
            postContains.length > 0
              ? Array.from(new Set(['id', ...postContains.map((p) => p.col)])).join(', ')
              : 'id';
          let candidates = (
            db.prepare(`SELECT ${preCols} FROM ${this.table} ${whereSql}`).all(...(whereParams as never[])) as Record<
              string,
              unknown
            >[]
          ).map(deserializeRow);
          if (postContains.length > 0) {
            candidates = candidates.filter((row) =>
              postContains.every(({ col, val }) => {
                const target = row[col];
                if (!target || typeof target !== 'object') return false;
                return Object.entries(val).every(
                  ([k, v]) => (target as Record<string, unknown>)[k] === v
                );
              })
            );
          }
          matchedIds = candidates.map((r) => String(r.id)).filter(Boolean);
        }

        if (matchedIds !== null) {
          if (matchedIds.length > 0) {
            const idPlaceholders = matchedIds.map(() => '?').join(', ');
            db.prepare(`UPDATE ${this.table} SET ${setSql} WHERE id IN (${idPlaceholders})`).run(
              ...([...setParams, ...matchedIds] as never[])
            );
          }
        } else {
          db.prepare(`UPDATE ${this.table} SET ${setSql} ${whereSql}`).run(
            ...([...setParams, ...whereParams] as never[])
          );
        }

        if (this.wantReturnSelect) {
          const rows =
            matchedIds && matchedIds.length > 0
              ? (db
                  .prepare(
                    `SELECT ${this.formatColumns()} FROM ${this.table} WHERE id IN (${matchedIds.map(() => '?').join(', ')})`
                  )
                  .all(...(matchedIds as never[])) as Record<string, unknown>[])
              : [];
          const deserialized = rows.map(deserializeRow);
          if (this.singleMode === 'single' || this.singleMode === 'maybeSingle') {
            const item = deserialized[0] ?? null;
            if (this.singleMode === 'single' && !item) {
              return { data: null, error: { message: 'Row not found.' } };
            }
            return { data: item, error: null };
          }
          return { data: deserialized, error: null };
        }
        return { data: null, error: null };
      }

      if (this.mode === 'delete') {
        const { sql: whereSql, params: whereParams, postContains } = this.buildWhereClause();
        if (postContains.length > 0) {
          const preCols = Array.from(new Set(['id', ...postContains.map((p) => p.col)])).join(', ');
          const candidates = (
            db.prepare(`SELECT ${preCols} FROM ${this.table} ${whereSql}`).all(...(whereParams as never[])) as Record<
              string,
              unknown
            >[]
          )
            .map(deserializeRow)
            .filter((row) =>
              postContains.every(({ col, val }) => {
                const target = row[col];
                if (!target || typeof target !== 'object') return false;
                return Object.entries(val).every(
                  ([k, v]) => (target as Record<string, unknown>)[k] === v
                );
              })
            );
          const matchedIds = candidates.map((r) => String(r.id)).filter(Boolean);
          if (matchedIds.length > 0) {
            db.prepare(
              `DELETE FROM ${this.table} WHERE id IN (${matchedIds.map(() => '?').join(', ')})`
            ).run(...(matchedIds as never[]));
          }
          return { data: null, error: null };
        }
        db.prepare(`DELETE FROM ${this.table} ${whereSql}`).run(...(whereParams as never[]));
        return { data: null, error: null };
      }

      // SELECT mode
      const { sql: whereSql, params: whereParams, postContains } = this.buildWhereClause();
      const orderSql = this.orderBy
        ? `ORDER BY ${this.orderBy.col} ${this.orderBy.ascending ? 'ASC' : 'DESC'}`
        : '';
      const limitSql = this.limitVal !== null && postContains.length === 0 ? `LIMIT ${Number(this.limitVal)}` : '';

      const requestedCols =
        !this.selectCols || this.selectCols.trim() === '*'
          ? null
          : this.selectCols.split(',').map((c) => sanitizeIdentifier(c.trim()));
      const queryCols =
        requestedCols && postContains.length > 0
          ? Array.from(new Set([...requestedCols, ...postContains.map((p) => p.col)])).join(', ')
          : this.formatColumns();

      const rows = db
        .prepare(`SELECT ${queryCols} FROM ${this.table} ${whereSql} ${orderSql} ${limitSql}`)
        .all(...(whereParams as never[])) as Record<string, unknown>[];

      let deserialized = rows.map(deserializeRow);

      if (postContains.length > 0) {
        deserialized = deserialized.filter((row) =>
          postContains.every(({ col, val }) => {
            const target = row[col];
            if (!target || typeof target !== 'object') return false;
            return Object.entries(val).every(
              ([k, v]) => (target as Record<string, unknown>)[k] === v
            );
          })
        );
        if (requestedCols) {
          deserialized = deserialized.map((row) => {
            const projected: Record<string, unknown> = {};
            for (const col of requestedCols) {
              projected[col] = row[col];
            }
            return projected;
          });
        }
        if (this.limitVal !== null) {
          deserialized = deserialized.slice(0, this.limitVal);
        }
      }

      const count = this.countExact ? deserialized.length : null;
      if (this.headOnly) {
        return { data: null, error: null, count };
      }

      if (this.singleMode === 'single') {
        if (deserialized.length === 0) {
          return { data: null, error: { message: 'Row not found.' } };
        }
        return { data: deserialized[0], error: null, count };
      }

      if (this.singleMode === 'maybeSingle') {
        return { data: deserialized[0] ?? null, error: null, count };
      }

      return { data: deserialized, error: null, count };
    } catch (err) {
      return { data: null, error: { message: (err as Error)?.message ?? 'SQLite query failed.' } };
    }
  }

  then<TResult1 = QueryResult<unknown>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<unknown>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export function createSqliteClient(sessionUser: SessionPayload | null = null) {
  return {
    from(table: string) {
      return new SqliteQueryBuilder(table);
    },
    auth: {
      async getUser() {
        if (!sessionUser) {
          return { data: { user: null }, error: null };
        }
        try {
          const db = getSqliteDb();
          const row = db
            .prepare(
              `SELECT u.id, u.email, p.first_name, p.last_name, p.role
               FROM app_users u
               JOIN profiles p ON p.user_id = u.id
               WHERE u.id = ?`
            )
            .get(sessionUser.userId) as
            | { id: string; email: string; first_name: string; last_name: string; role: string }
            | undefined;
          if (!row) {
            return { data: { user: null }, error: null };
          }
          const role =
            row.role === 'administrator' || row.role === 'instructor' ? row.role : 'student';
          return {
            data: {
              user: {
                id: row.id,
                email: row.email,
                user_metadata: {
                  first_name: row.first_name,
                  last_name: row.last_name,
                  role
                }
              }
            },
            error: null
          };
        } catch {
          return { data: { user: null }, error: null };
        }
      },
      admin: {
        async createUser(payload: {
          email: string;
          password: string;
          user_metadata?: Record<string, unknown>;
        }) {
          try {
            const db = getSqliteDb();
            const normalizedEmail = payload.email.trim().toLowerCase();
            const existing = db
              .prepare('SELECT id FROM app_users WHERE LOWER(email) = LOWER(?)')
              .get(normalizedEmail) as { id: string } | undefined;
            if (existing) {
              return {
                data: { user: null },
                error: { message: 'An account with this email already exists.' }
              };
            }

            const id = crypto.randomUUID();
            const now = new Date().toISOString();
            const passwordHash = hashPassword(payload.password);
            const metadataJson = JSON.stringify(payload.user_metadata ?? {});

            db.prepare(
              `INSERT INTO app_users (id, email, password_hash, user_metadata, created_at, last_seen_at)
               VALUES (?, ?, ?, ?, ?, ?)`
            ).run(id, normalizedEmail, passwordHash, metadataJson, now, now);

            return {
              data: {
                user: {
                  id,
                  email: normalizedEmail,
                  user_metadata: payload.user_metadata ?? {}
                }
              },
              error: null
            };
          } catch (err) {
            return {
              data: { user: null },
              error: { message: (err as Error)?.message ?? 'Unable to create user.' }
            };
          }
        },
        async deleteUser(userId: string) {
          try {
            const db = getSqliteDb();
            db.prepare('DELETE FROM app_users WHERE id = ?').run(userId);
            return { data: {}, error: null };
          } catch (err) {
            return { data: null, error: { message: (err as Error)?.message ?? 'Unable to delete user.' } };
          }
        }
      }
    }
  };
}
