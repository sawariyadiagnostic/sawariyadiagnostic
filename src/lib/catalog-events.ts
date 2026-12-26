export interface CatalogSearchDetail {
  query?: string;
  tab?: 'panels' | 'tests';
  panelId?: string;
  testId?: string;
  openModal?: boolean;
}

const PENDING_KEY = '__sawariyaPendingCatalogSearch';

export function dispatchCatalogSearch(detail: CatalogSearchDetail): void {
  if (typeof window === 'undefined') return;
  (window as unknown as Record<string, CatalogSearchDetail | undefined>)[PENDING_KEY] = detail;
  window.dispatchEvent(new CustomEvent<CatalogSearchDetail>('sawariya:search', { detail }));
}

export function consumePendingCatalogSearch(): CatalogSearchDetail | undefined {
  if (typeof window === 'undefined') return undefined;
  const store = window as unknown as Record<string, CatalogSearchDetail | undefined>;
  const pending = store[PENDING_KEY];
  if (pending) {
    delete store[PENDING_KEY];
  }
  return pending;
}
