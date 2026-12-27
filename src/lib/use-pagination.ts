import { useCallback, useMemo, useState } from 'react';

export function usePagination<T>(items: T[], pageSize: number) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;

  const resetPage = useCallback(() => setPage(1), []);
  const visibleItems = useMemo(() => items.slice(start, start + pageSize), [items, start, pageSize]);

  return {
    page: currentPage,
    setPage,
    resetPage,
    totalPages,
    start,
    visibleItems,
  };
}
