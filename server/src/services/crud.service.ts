import type { Model, SortOrder } from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { parsePagination, buildPaginationMeta, parseSort } from '../utils/pagination.js';

export interface CrudServiceOptions {
  searchFields?: string[];
  defaultSort?: Record<string, SortOrder>;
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

function escapeRegex(value: unknown): string {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createCrudService(
  model: Model<any>,
  { searchFields = [], defaultSort = { order: 1, createdAt: -1 } }: CrudServiceOptions = {}
) {
  return {
    async list(query: CrudListQuery = {}, extraFilter: Record<string, unknown> = {}) {
      const { page, limit, skip } = parsePagination(query);
      const filter: Record<string, unknown> = { ...extraFilter };

      if (query.status && query.status !== 'all') {
        filter.status = query.status;
      }
      if (query.category && query.category !== 'all') {
        filter.category = query.category;
      }
      if (query.group && query.group !== 'all') {
        filter.group = query.group;
      }
      if (query.kind && query.kind !== 'all') {
        filter.kind = query.kind;
      }
      if (query.isRead !== undefined && query.isRead !== '') {
        filter.isRead = query.isRead === 'true' || query.isRead === true;
      }
      if (query.isActive !== undefined && query.isActive !== '') {
        filter.isActive = query.isActive === 'true' || query.isActive === true;
      }
      if (query.flaggedGuardrail !== undefined && query.flaggedGuardrail !== '') {
        filter.flaggedGuardrail =
          query.flaggedGuardrail === 'true' || query.flaggedGuardrail === true;
      }
      if (query.q && searchFields.length > 0) {
        const regex = new RegExp(escapeRegex(query.q), 'i');
        filter.$or = searchFields.map((field) => ({ [field]: regex }));
      }

      const sort = parseSort(query.sort, defaultSort);
      const [items, total] = await Promise.all([
        model.find(filter).sort(sort).skip(skip).limit(limit).lean(),
        model.countDocuments(filter),
      ]);

      return { data: items, meta: buildPaginationMeta({ page, limit, total }) };
    },

    async getById(id: string) {
      const doc = await model.findById(id).lean();
      if (!doc) {
        throw new AppError(`${model.modelName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return doc;
    },

    async create(payload: Record<string, unknown>) {
      const doc = await model.create(payload);
      return doc.toObject();
    },

    async update(id: string, payload: Record<string, unknown>) {
      const doc = await model
        .findByIdAndUpdate(id, payload, {
          returnDocument: 'after',
          runValidators: true,
        })
        .lean();
      if (!doc) {
        throw new AppError(`${model.modelName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return doc;
    },

    async remove(id: string) {
      const doc = await model.findByIdAndDelete(id);
      if (!doc) {
        throw new AppError(`${model.modelName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return { deleted: true };
    },
  };
}
