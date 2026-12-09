import { getCategory } from '../domain/categories';
import type { CategoryTotal } from '../domain/monthly';
import { Money } from './ui';

/** Horizontal bars, widths relative to the largest category. */
export function CategoryBars({ items, total, tone }: { items: CategoryTotal[]; total: number; tone: 'expense' | 'income' }) {
  const max = items[0]?.total ?? 0;
  return (
    <ul className="bars">
      {items.map((item) => {
        const cat = getCategory(item.category);
        const share = total > 0 ? Math.round((item.total / total) * 100) : 0;
        return (
          <li key={item.category}>
            <div className="bar-head">
              <span className="bar-label">
                <span aria-hidden="true">{cat?.icon ?? '•'}</span> {cat?.label ?? 'Sin categoría'}
              </span>
              <Money cents={item.total} />
            </div>
            <div className="bar-track" aria-hidden="true">
              <div className={`bar-fill tone-${tone}`} style={{ width: `${max > 0 ? (item.total / max) * 100 : 0}%` }} />
            </div>
            <span className="bar-meta">
              {share} % · {item.count} {item.count === 1 ? 'movimiento' : 'movimientos'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
