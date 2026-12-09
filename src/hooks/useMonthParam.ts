import { useSearchParams } from 'react-router-dom';
import { monthKey, todayIso } from '../domain/dates';

/** Selected month lives in the URL (?mes=2026-12) so going back keeps it. */
export function useMonthParam(): [string, (month: string) => void] {
  const [params, setParams] = useSearchParams();
  const current = monthKey(todayIso());
  const raw = params.get('mes');
  const month = raw && /^\d{4}-\d{2}$/.test(raw) ? raw : current;
  const setMonth = (next: string) => {
    setParams(next === current ? {} : { mes: next }, { replace: true });
  };
  return [month, setMonth];
}
