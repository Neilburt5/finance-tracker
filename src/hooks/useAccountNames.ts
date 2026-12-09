import { useCallback, useMemo } from 'react';
import type { Account } from '../domain/types';

export function useAccountNames(accounts: Account[] | undefined) {
  const map = useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a.name])), [accounts]);
  return useCallback((id: string | null) => (id ? map.get(id) ?? 'Cuenta borrada' : '—'), [map]);
}
