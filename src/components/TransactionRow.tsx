import { Link } from 'react-router-dom';
import { getCategory } from '../domain/categories';
import type { Transaction } from '../domain/types';
import { Money } from './ui';

export function TransactionRow({ tx, accountName }: { tx: Transaction; accountName: (id: string | null) => string }) {
  const cat = getCategory(tx.category);
  const title =
    tx.type === 'transfer'
      ? `${accountName(tx.accountId)} → ${accountName(tx.toAccountId)}`
      : tx.note || cat?.label || 'Movimiento';
  const noteIsLabel = !!tx.note && tx.note === cat?.label;
  const subtitle =
    tx.type === 'transfer' ? tx.note || 'Transferencia' : tx.note && !noteIsLabel ? cat?.label : accountName(tx.accountId);
  const cents = tx.type === 'expense' ? -tx.amount : tx.type === 'income' ? tx.amount : 0;
  return (
    <li>
      <Link to={`/movimiento/${tx.id}`} className="tx-row">
        <span className={`tx-icon type-${tx.type}`} aria-hidden="true">
          {tx.type === 'transfer' ? '⇄' : cat?.icon ?? '•'}
        </span>
        <span className="tx-text">
          <span className="tx-title">{title}</span>
          {subtitle && <span className="tx-sub">{subtitle}{tx.subscriptionId ? ' · suscripción' : ''}</span>}
        </span>
        {tx.type === 'transfer' ? <Money cents={tx.amount} tone="plain" className="tx-amount" /> : <Money cents={cents} tone="auto" signed className="tx-amount" />}
      </Link>
    </li>
  );
}
