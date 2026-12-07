export function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function buildPaginationMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function parseSort(sortParam, fallback = { order: 1, createdAt: -1 }) {
  if (!sortParam || typeof sortParam !== 'string') return fallback;
  const [field, dir] = sortParam.split(':');
  if (!field) return fallback;
  return { [field]: dir === 'desc' ? -1 : 1 };
}
