import { useState } from 'react';
import { Link } from 'react-router-dom';
import { repo } from '../data/repository';
import { chargeStatus, describeDue } from '../domain/subscriptions';
import type { Subscription } from '../domain/types';
import { formatDayShort } from '../domain/dates';
import { Money } from './ui';

/** Subscriptions due soon with a one-tap "Cobrado" that records the expense. */
export function UpcomingList({ subs, today }: { subs: Subscription[]; today: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const charge = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await repo.recordCharge(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo apuntar el cobro.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <ul className="sub-list">
        {subs.map((s) => {
          const status = chargeStatus(s, today);
          const due = status === 'today' || status === 'overdue';
          return (
            <li key={s.id} className={`sub-row status-${status}`}>
              <Link to={`/suscripcion/${s.id}`} className="sub-main">
                <span className="sub-name">{s.name}</span>
                <span className="sub-when">
                  {describeDue(s.nextCharge, today)} · {formatDayShort(s.nextCharge)}
                </span>
              </Link>
              <Money cents={s.amount} />
              {due && (
                <button type="button" className="btn-small" disabled={busy === s.id} onClick={() => charge(s.id)}>
                  Cobrado
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p className="error">{error}</p>}
    </>
  );
}
