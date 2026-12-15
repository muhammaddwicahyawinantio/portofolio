export type SortDirection = 1 | -1;

export interface PaginationQuery {
  page?: string | number;
  limit?: string | number;
}

export function parsePagination(query: PaginationQuery = {}) {
  const page = Math.max(1, Number.parseInt(String(query.page ?? ''), 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(String(query.limit ?? ''), 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function buildPaginationMeta({
  page,
  limit,
  total,
}: {
  page: number;
  limit: number;
  total: number;
}) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function parseSort(
  sortParam: unknown,
  fallback: Record<string, SortDirection> = { order: 1, createdAt: -1 }
): Record<string, SortDirection> {
  if (!sortParam || typeof sortParam !== 'string') return fallback;
  const [field, dir] = sortParam.split(':');
  if (!field) return fallback;
  return { [field]: dir === 'desc' ? -1 : 1 };
}
