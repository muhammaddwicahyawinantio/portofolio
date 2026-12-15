import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination, buildPaginationMeta, parseSort, type SortDirection } from '../utils/pagination.js';
import { throwIfDbError } from './dbErrors.js';
import { payloadToSnake, toSnakeColumn } from './mappers.js';

export interface CrudRepoOptions<T = any> {
  table: string;
  resourceName: string;
  mapper: (row: any) => T;
  searchFields?: string[];
  defaultSort?: Record<string, SortDirection>;
}

export interface CrudListQuery {
  page?: string | number;
  limit?: string | number;
  sort?: string;
  status?: string;
  category?: string;
  group?: string;
  kind?: string;
  isRead?: string | boolean;
  isActive?: string | boolean;
  flaggedGuardrail?: string | boolean;
  q?: string;
  [key: string]: unknown;
}

export function matchesSearchFields(row: Record<string, any>, q: string, fields: string[]): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((field) => {
    const val = row[field];
    if (val === null || val === undefined) return false;
    if (typeof val === 'string') return val.toLowerCase().includes(needle);
    if (Array.isArray(val)) return val.some((item) => String(item).toLowerCase().includes(needle));
    if (typeof val === 'object') return JSON.stringify(val).toLowerCase().includes(needle);
    return String(val).toLowerCase().includes(needle);
  });
}

export function createCrudRepository<T = any>({
  table,
  resourceName,
  mapper,
  searchFields = [],
  defaultSort = { order: 1, createdAt: -1 },
}: CrudRepoOptions<T>) {
  return {
    async list(query: CrudListQuery = {}, extraFilter: Record<string, unknown> = {}) {
      const supabase = getSupabaseClient();
      const { page, limit, skip } = parsePagination(query);

      let req = supabase.from(table).select('*', { count: 'exact' });

      for (const [key, val] of Object.entries(extraFilter)) {
        if (val !== undefined) {
          req = req.eq(toSnakeColumn(key), val);
        }
      }

      if (typeof query.status === 'string' && query.status && query.status !== 'all') {
        req = req.eq('status', query.status);
      }
      if (typeof query.category === 'string' && query.category && query.category !== 'all') {
        req = req.eq('category', query.category);
      }
      if (typeof query.group === 'string' && query.group && query.group !== 'all') {
        req = req.eq('group', query.group);
      }
      if (typeof query.kind === 'string' && query.kind && query.kind !== 'all') {
        req = req.eq('kind', query.kind);
      }
      if (query.isActive !== undefined && query.isActive !== '') {
        req = req.eq('is_active', query.isActive === 'true' || query.isActive === true);
      }

      const sort = parseSort(query.sort, defaultSort);
      for (const [field, dir] of Object.entries(sort)) {
        req = req.order(toSnakeColumn(field), { ascending: dir === 1 });
      }

      const searchTerm = typeof query.q === 'string' ? query.q.trim() : '';
      if (searchTerm && searchFields.length > 0) {
        const { data: rows, error } = await req;
        throwIfDbError(error);
        const mapped = (rows || []).map(mapper) as Array<Record<string, any>>;
        const filtered = mapped.filter((item) => matchesSearchFields(item, searchTerm, searchFields));
        const total = filtered.length;
        const paged = filtered.slice(skip, skip + limit);
        return { data: paged, meta: buildPaginationMeta({ page, limit, total }) };
      }

      const { data: rows, error, count } = await req.range(skip, skip + limit - 1);
      throwIfDbError(error);

      const items = (rows || []).map(mapper);
      const total = count ?? items.length;
      return { data: items, meta: buildPaginationMeta({ page, limit, total }) };
    },

    async getById(id: string) {
      const supabase = getSupabaseClient();
      const { data: row, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle();
      throwIfDbError(error);
      if (!row) {
        throw new AppError(`${resourceName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return mapper(row);
    },

    async create(payload: Record<string, unknown>) {
      const supabase = getSupabaseClient();
      const snake = payloadToSnake(payload);
      const { data: row, error } = await supabase.from(table).insert(snake).select('*').single();
      throwIfDbError(error);
      return mapper(row);
    },

    async update(id: string, payload: Record<string, unknown>) {
      const supabase = getSupabaseClient();
      const snake = payloadToSnake(payload);
      const { data: row, error } = await supabase
        .from(table)
        .update(snake)
        .eq('id', id)
        .select('*')
        .maybeSingle();
      throwIfDbError(error);
      if (!row) {
        throw new AppError(`${resourceName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return mapper(row);
    },

    async remove(id: string) {
      const supabase = getSupabaseClient();
      const { data: row, error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)
        .select('id')
        .maybeSingle();
      throwIfDbError(error);
      if (!row) {
        throw new AppError(`${resourceName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return { deleted: true };
    },
  };
}
