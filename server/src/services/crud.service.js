import { AppError } from '../utils/AppError.js';
import { parsePagination, buildPaginationMeta, parseSort } from '../utils/pagination.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createCrudService(Model, { searchFields = [], defaultSort = { order: 1, createdAt: -1 } } = {}) {
  return {
    async list(query = {}, extraFilter = {}) {
      const { page, limit, skip } = parsePagination(query);
      const filter = { ...extraFilter };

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
        Model.find(filter).sort(sort).skip(skip).limit(limit).lean(),
        Model.countDocuments(filter),
      ]);

      return { data: items, meta: buildPaginationMeta({ page, limit, total }) };
    },

    async getById(id) {
      const doc = await Model.findById(id).lean();
      if (!doc) {
        throw new AppError(`${Model.modelName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return doc;
    },

    async create(payload) {
      const doc = await Model.create(payload);
      return doc.toObject();
    },

    async update(id, payload) {
      const doc = await Model.findByIdAndUpdate(id, payload, {
        returnDocument: 'after',
        runValidators: true,
      }).lean();
      if (!doc) {
        throw new AppError(`${Model.modelName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return doc;
    },

    async remove(id) {
      const doc = await Model.findByIdAndDelete(id);
      if (!doc) {
        throw new AppError(`${Model.modelName} not found`, { statusCode: 404, code: 'NOT_FOUND' });
      }
      return { deleted: true };
    },
  };
}
