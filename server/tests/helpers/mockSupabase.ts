import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseClientForTesting } from '../../src/config/supabase.js';

type Row = Record<string, any>;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

function applyDefaults(table: string, input: Row): Row {
  const now = new Date().toISOString();
  const row: Row = {
    id: input.id || crypto.randomUUID(),
    ...clone(input),
  };

  if (table !== 'media' && table !== 'chat_sessions' && table !== 'chat_messages') {
    row.created_at = row.created_at || now;
    row.updated_at = row.updated_at || now;
  } else {
    row.created_at = row.created_at || now;
  }

  if (table === 'projects') {
    row.gallery_media_ids = row.gallery_media_ids ?? [];
    row.tags = row.tags ?? [];
    row.stack = row.stack ?? [];
    row.links = row.links ?? { live: '', repo: '' };
    row.order = row.order ?? 0;
    row.featured = row.featured ?? false;
    row.status = row.status ?? 'draft';
  }
  if (table === 'bookings') {
    row.status = row.status ?? 'pending';
    row.visitor_timezone = row.visitor_timezone ?? 'Asia/Makassar';
    row.meeting_url = row.meeting_url ?? '';
    row.admin_note = row.admin_note ?? '';
  }
  if (table === 'knowledge_docs') {
    row.tags = row.tags ?? [];
    row.source = row.source ?? 'admin';
    row.is_active = row.is_active ?? true;
  }
  if (table === 'assets_3d') {
    row.tags = row.tags ?? [];
    row.order = row.order ?? 0;
    row.published = row.published ?? true;
  }
  if (table === 'tracks') {
    row.order = row.order ?? 0;
    row.published = row.published ?? true;
  }
  if (table === 'works') {
    row.stack = row.stack ?? [];
    row.tone = row.tone ?? '#cfcfcf';
    row.featured = row.featured ?? false;
    row.published = row.published ?? true;
    row.order = row.order ?? 0;
  }
  if (table === 'profiles') {
    row.singleton_key = row.singleton_key ?? 'default';
    row.open_for_work = row.open_for_work ?? true;
    row.id_enabled = row.id_enabled ?? true;
    row.setup_devices = row.setup_devices ?? [];
    row.socials = row.socials ?? [];
  }

  return row;
}

export function createInMemorySupabase() {
  const tables = new Map<string, Row[]>();
  const getTable = (name: string) => {
    if (!tables.has(name)) tables.set(name, []);
    return tables.get(name)!;
  };

  function enrichJoins(table: string, row: Row, selectStr: string): Row {
    const out = clone(row);
    const mediaRows = getTable('media');
    const findMedia = (id: string | null | undefined) => {
      if (!id) return null;
      const m = mediaRows.find((r) => r.id === id);
      return m ? { id: m.id, url: m.url, alt: m.alt ?? '' } : null;
    };

    if (table === 'projects' && selectStr.includes('cover:media')) {
      out.cover = findMedia(row.cover_media_id);
    }
    if (table === 'creative_items' && selectStr.includes('cover:media')) {
      out.cover = findMedia(row.cover_media_id);
    }
    if (table === 'profiles' && selectStr.includes('avatar:media')) {
      out.avatar = findMedia(row.avatar_media_id);
      out.heroImage = findMedia(row.hero_image_media_id);
      out.aboutBackImage = findMedia(row.about_back_image_media_id);
      out.setupImage = findMedia(row.setup_image_media_id);
    }
    return out;
  }

  function validateConstraints(table: string, candidate: Row, existingIndex = -1) {
    const rows = getTable(table);
    const others = rows.filter((_, i) => i !== existingIndex);

    if (candidate.id && !UUID_REGEX.test(String(candidate.id))) {
      return { code: '22P02', message: `invalid input syntax for type uuid: "${candidate.id}"` };
    }

    const uniqueCols: Record<string, string[]> = {
      users: ['email'],
      media: ['storage_key'],
      profiles: ['singleton_key'],
      projects: ['slug'],
      works: ['slug'],
      creative_items: ['slug'],
      availability: ['singleton_key'],
      knowledge_docs: ['slug'],
      chat_sessions: ['session_id'],
      assets_3d: ['slug'],
      tracks: ['seed_key'],
    };

    for (const col of uniqueCols[table] || []) {
      if (candidate[col] !== null && candidate[col] !== undefined) {
        if (others.some((r) => r[col] === candidate[col])) {
          return { code: '23505', message: `duplicate key value violates unique constraint "${table}_${col}_key"` };
        }
      }
    }

    if (table === 'skills') {
      if (others.some((r) => r.name === candidate.name && r.group === candidate.group)) {
        return { code: '23505', message: 'duplicate key value violates unique constraint "skills_name_group_key"' };
      }
    }

    if (
      table === 'bookings' &&
      candidate.start &&
      ['pending', 'approved'].includes(candidate.status)
    ) {
      const startMs = new Date(candidate.start).getTime();
      if (
        others.some(
          (r) =>
            r.start &&
            ['pending', 'approved'].includes(r.status) &&
            new Date(r.start).getTime() === startMs
        )
      ) {
        return {
          code: '23505',
          message: 'duplicate key value violates unique constraint "bookings_active_slot_uidx"',
        };
      }
    }

    return null;
  }

  function buildQuery(table: string) {
    let mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    let selectStr = '*';
    let wantCount = false;
    let headOnly = false;
    let payload: any = null;
    let upsertOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {};
    const filters: Array<(row: Row) => boolean> = [];
    const orders: Array<{ col: string; ascending: boolean }> = [];
    let rangeBounds: [number, number] | null = null;
    let limitCount: number | null = null;
    let singleMode: 'none' | 'single' | 'maybeSingle' = 'none';

    const builder: any = {
      select(cols = '*', opts?: { count?: 'exact'; head?: boolean }) {
        selectStr = cols;
        if (opts?.count === 'exact') wantCount = true;
        if (opts?.head) headOnly = true;
        return builder;
      },
      insert(data: any) {
        mode = 'insert';
        payload = data;
        return builder;
      },
      upsert(data: any, opts: { onConflict?: string; ignoreDuplicates?: boolean } = {}) {
        mode = 'upsert';
        payload = data;
        upsertOpts = opts;
        return builder;
      },
      update(data: any) {
        mode = 'update';
        payload = data;
        return builder;
      },
      delete(opts?: { count?: 'exact' }) {
        mode = 'delete';
        if (opts?.count === 'exact') wantCount = true;
        return builder;
      },
      eq(col: string, val: any) {
        if (col === 'id' && val && !UUID_REGEX.test(String(val))) {
          filters.push(() => {
            throw Object.assign(new Error(`invalid input syntax for type uuid: "${val}"`), { code: '22P02' });
          });
          return builder;
        }
        filters.push((r) => r[col] === val);
        return builder;
      },
      neq(col: string, val: any) {
        filters.push((r) => r[col] !== val);
        return builder;
      },
      gte(col: string, val: any) {
        filters.push((r) => r[col] != null && new Date(r[col]).getTime() >= new Date(val).getTime());
        return builder;
      },
      lt(col: string, val: any) {
        filters.push((r) => r[col] != null && new Date(r[col]).getTime() < new Date(val).getTime());
        return builder;
      },
      lte(col: string, val: any) {
        filters.push((r) => r[col] != null && new Date(r[col]).getTime() <= new Date(val).getTime());
        return builder;
      },
      in(col: string, vals: any[]) {
        filters.push((r) => vals.includes(r[col]));
        return builder;
      },
      not(col: string, op: string, val: any) {
        if (op === 'is' && val === null) {
          filters.push((r) => r[col] !== null && r[col] !== undefined);
        }
        return builder;
      },
      contains(col: string, vals: any[]) {
        filters.push((r) => Array.isArray(r[col]) && vals.every((v) => r[col].includes(v)));
        return builder;
      },
      ilike(col: string, pattern: string) {
        const needle = pattern.replace(/%/g, '').toLowerCase();
        filters.push((r) => String(r[col] ?? '').toLowerCase().includes(needle));
        return builder;
      },
      or(expr: string) {
        const parts = expr.split(',').map((p) => p.trim());
        filters.push((r) =>
          parts.some((part) => {
            if (part.includes('.ilike.')) {
              const [col, pat] = part.split('.ilike.');
              const needle = pat.replace(/%/g, '').toLowerCase();
              return String(r[col] ?? '').toLowerCase().includes(needle);
            }
            if (part.includes('.eq.')) {
              const [col, val] = part.split('.eq.');
              return String(r[col] ?? '') === val;
            }
            return false;
          })
        );
        return builder;
      },
      order(col: string, opts: { ascending?: boolean } = {}) {
        orders.push({ col, ascending: opts.ascending !== false });
        return builder;
      },
      range(from: number, to: number) {
        rangeBounds = [from, to];
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      single() {
        singleMode = 'single';
        return builder;
      },
      maybeSingle() {
        singleMode = 'maybeSingle';
        return builder;
      },
      then(resolve: any, reject: any) {
        try {
          const result = execute();
          return Promise.resolve(result).then(resolve, reject);
        } catch (err) {
          return Promise.resolve({ data: null, error: err, count: null }).then(resolve, reject);
        }
      },
    };

    function execute() {
      const rows = getTable(table);

      if (mode === 'insert') {
        const items = Array.isArray(payload) ? payload : [payload];
        const inserted: Row[] = [];
        for (const item of items) {
          const candidate = applyDefaults(table, item);
          const err = validateConstraints(table, candidate);
          if (err) return { data: null, error: err, count: null };
          rows.push(candidate);
          inserted.push(enrichJoins(table, candidate, selectStr));
        }
        return {
          data: singleMode !== 'none' ? inserted[0] ?? null : inserted,
          error: null,
          count: inserted.length,
        };
      }

      if (mode === 'upsert') {
        const items = Array.isArray(payload) ? payload : [payload];
        const conflictCols = (upsertOpts.onConflict || 'id').split(',').map((s) => s.trim());
        const out: Row[] = [];
        for (const item of items) {
          const idx = rows.findIndex((r) => conflictCols.every((c) => r[c] !== undefined && r[c] === item[c]));
          if (idx >= 0) {
            if (upsertOpts.ignoreDuplicates) {
              out.push(enrichJoins(table, rows[idx], selectStr));
              continue;
            }
            const merged = { ...rows[idx], ...clone(item), updated_at: new Date().toISOString() };
            const err = validateConstraints(table, merged, idx);
            if (err) return { data: null, error: err, count: null };
            rows[idx] = merged;
            out.push(enrichJoins(table, merged, selectStr));
          } else {
            const candidate = applyDefaults(table, item);
            const err = validateConstraints(table, candidate);
            if (err) return { data: null, error: err, count: null };
            rows.push(candidate);
            out.push(enrichJoins(table, candidate, selectStr));
          }
        }
        return {
          data: singleMode !== 'none' ? out[0] ?? null : out,
          error: null,
          count: out.length,
        };
      }

      let matched: Row[];
      try {
        matched = rows.filter((r) => filters.every((fn) => fn(r)));
      } catch (err: any) {
        return { data: null, error: { code: err.code || '22P02', message: err.message }, count: null };
      }

      if (mode === 'update') {
        const updated: Row[] = [];
        for (const m of matched) {
          const idx = rows.indexOf(m);
          const next = { ...m, ...clone(payload), updated_at: new Date().toISOString() };
          const err = validateConstraints(table, next, idx);
          if (err) return { data: null, error: err, count: null };
          rows[idx] = next;
          updated.push(enrichJoins(table, next, selectStr));
        }
        return {
          data: singleMode !== 'none' ? updated[0] ?? null : updated,
          error: null,
          count: updated.length,
        };
      }

      if (mode === 'delete') {
        const deleted: Row[] = [];
        for (const m of matched) {
          const idx = rows.indexOf(m);
          if (idx >= 0) {
            rows.splice(idx, 1);
            deleted.push(enrichJoins(table, m, selectStr));
          }
        }
        // Simulate ON DELETE SET NULL for media
        if (table === 'media') {
          for (const d of deleted) {
            for (const p of getTable('projects')) {
              if (p.cover_media_id === d.id) p.cover_media_id = null;
            }
            for (const prof of getTable('profiles')) {
              if (prof.avatar_media_id === d.id) prof.avatar_media_id = null;
              if (prof.hero_image_media_id === d.id) prof.hero_image_media_id = null;
              if (prof.about_back_image_media_id === d.id) prof.about_back_image_media_id = null;
              if (prof.setup_image_media_id === d.id) prof.setup_image_media_id = null;
            }
            for (const cr of getTable('creative_items')) {
              if (cr.cover_media_id === d.id) cr.cover_media_id = null;
            }
          }
        }
        if (table === 'chat_sessions') {
          const msgs = getTable('chat_messages');
          for (const d of deleted) {
            for (let i = msgs.length - 1; i >= 0; i--) {
              if (msgs[i].session_id === d.session_id) msgs.splice(i, 1);
            }
          }
        }
        return {
          data: singleMode !== 'none' ? deleted[0] ?? null : deleted,
          error: null,
          count: wantCount ? deleted.length : null,
        };
      }

      // SELECT mode
      let sorted = [...matched];
      if (orders.length > 0) {
        sorted.sort((a, b) => {
          for (const { col, ascending } of orders) {
            const av = a[col];
            const bv = b[col];
            if (av === bv) continue;
            if (av === null || av === undefined) return ascending ? 1 : -1;
            if (bv === null || bv === undefined) return ascending ? -1 : 1;
            const cmp = av < bv ? -1 : 1;
            return ascending ? cmp : -cmp;
          }
          return 0;
        });
      }

      const totalCount = sorted.length;
      if (rangeBounds) {
        sorted = sorted.slice(rangeBounds[0], rangeBounds[1] + 1);
      } else if (limitCount !== null) {
        sorted = sorted.slice(0, limitCount);
      }

      if (headOnly) {
        return { data: null, error: null, count: wantCount ? totalCount : null };
      }

      const enriched = sorted.map((r) => enrichJoins(table, r, selectStr));
      if (singleMode === 'single' || singleMode === 'maybeSingle') {
        return {
          data: enriched[0] ?? null,
          error: null,
          count: wantCount ? totalCount : null,
        };
      }
      return { data: enriched, error: null, count: wantCount ? totalCount : null };
    }

    return builder;
  }

  const client = {
    from(table: string) {
      return buildQuery(table);
    },
    async rpc(fnName: string, args: Record<string, any> = {}) {
      if (fnName === 'remove_gallery_media_ref') {
        const targetId = args.target_media_id;
        for (const p of getTable('projects')) {
          if (Array.isArray(p.gallery_media_ids)) {
            p.gallery_media_ids = p.gallery_media_ids.filter((id: string) => id !== targetId);
          }
        }
        return { data: null, error: null };
      }
      if (fnName === 'get_chat_session_countries') {
        const countries = [
          ...new Set(getTable('chat_sessions').map((s) => s.country).filter(Boolean)),
        ].sort();
        return { data: countries.map((country) => ({ country })), error: null };
      }
      if (fnName === 'get_chat_session_stats') {
        const ids: string[] = args.session_ids || [];
        const msgs = getTable('chat_messages').filter((m) => ids.includes(m.session_id));
        const out = ids
          .map((sid) => {
            const list = msgs.filter((m) => m.session_id === sid);
            if (list.length === 0) return null;
            const userMsgs = list
              .filter((m) => m.role === 'user')
              .sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
            return {
              session_id: sid,
              message_count: list.length,
              kb_count: list.filter((m) => m.role === 'assistant' && m.used_knowledge).length,
              assistant_count: list.filter((m) => m.role === 'assistant').length,
              last_user_message: userMsgs[0]?.content ?? null,
            };
          })
          .filter(Boolean);
        return { data: out, error: null };
      }
      return { data: null, error: { message: `Unknown RPC: ${fnName}` } };
    },
    _reset() {
      tables.clear();
    },
  };

  return client;
}

export function setupMockSupabase() {
  const mock = createInMemorySupabase();
  setSupabaseClientForTesting(mock as unknown as SupabaseClient);
  return mock;
}
