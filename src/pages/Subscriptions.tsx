import { Link } from 'react-router-dom';
import { Empty, Loading, Money, PageHeader } from '../components/ui';
import { UpcomingList } from '../components/UpcomingList';
import { todayIso } from '../domain/dates';
import { PERIOD_LABELS } from '../domain/labels';
import { monthlyEquivalent, subscriptionTotals } from '../domain/subscriptions';
import { useFinanceData } from '../hooks/useFinanceData';

export function Subscriptions() {
  const data = useFinanceData();
  if (!data) return <Loading />;
  const today = todayIso();
  const active = data.subscriptions.filter((s) => s.active);
  const paused = data.subscriptions.filter((s) => !s.active);
  const totals = subscriptionTotals(data.subscriptions);

  return (
    <div className="screen">
      <PageHeader title="Suscripciones" action={<Link to="/suscripcion/nueva" className="btn-small">Añadir</Link>} />

      <section className="hero compact" aria-label="Coste de las suscripciones">
        <span className="hero-label">Te cuestan al mes</span>
        <Money cents={totals.monthly} className="hero-amount total" />
        <dl className="hero-split">
          <div><dt>Al año</dt><dd><Money cents={totals.yearly} /></dd></div>
          <div><dt>Activas</dt><dd className="money">{totals.activeCount}</dd></div>
        </dl>
      </section>

      {active.length === 0 ? (
        <Empty text="Apunta lo que pagas cada mes o cada año: Netflix, gimnasio, seguro, móvil…" to="/suscripcion/nueva" cta="Añadir suscripción" />
      ) : (
        <section className="panel" aria-label="Activas">
          <div className="panel-head"><h2>Por fecha de cobro</h2></div>
          <UpcomingList subs={active} today={today} />
        </section>
      )}

      {active.length > 0 && (
        <section className="panel" aria-label="Coste mensual por suscripción">
          <div className="panel-head"><h2>Lo que pesa cada una al mes</h2></div>
          <ul className="plain-list">
            {[...active].sort((a, b) => monthlyEquivalent(b) - monthlyEquivalent(a)).map((s) => (
              <li key={s.id}>
                <Link to={`/suscripcion/${s.id}`} className="plain-row">
                  <span>{s.name}<span className="tx-sub">{PERIOD_LABELS[s.period]}</span></span>
                  <Money cents={monthlyEquivalent(s)} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {paused.length > 0 && (
        <section className="panel" aria-label="Pausadas">
          <div className="panel-head"><h2>Pausadas o canceladas</h2></div>
          <ul className="plain-list">
            {paused.map((s) => (
              <li key={s.id}>
                <Link to={`/suscripcion/${s.id}`} className="plain-row muted-row">
                  <span>{s.name}</span>
                  <Money cents={s.amount} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
