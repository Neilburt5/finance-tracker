import { Link } from 'react-router-dom';
import { CategoryBars } from '../components/CategoryBars';
import { TransactionRow } from '../components/TransactionRow';
import { Loading, Money } from '../components/ui';
import { UpcomingList } from '../components/UpcomingList';
import { netWorth } from '../domain/balances';
import { daysBetween, formatMonth, monthKey, todayIso } from '../domain/dates';
import { sortTransactions, summarizeMonth } from '../domain/monthly';
import { upcomingCharges } from '../domain/subscriptions';
import { useFinanceData } from '../hooks/useFinanceData';
import { useAccountNames } from '../hooks/useAccountNames';
import { readLastBackup } from '../services/backupFile';

export function Home() {
  const data = useFinanceData();
  const accountName = useAccountNames(data?.accounts);
  if (!data) return <Loading />;

  const today = todayIso();
  const month = monthKey(today);
  const nw = netWorth(data.accounts, data.transactions, data.investments);
  const summary = summarizeMonth(data.transactions, month);
  const upcoming = upcomingCharges(data.subscriptions, today, 14);
  const recent = sortTransactions(data.transactions).slice(0, 5);
  const lastBackup = readLastBackup();
  const needsBackup =
    data.transactions.length >= 10 && (!lastBackup || daysBetween(lastBackup.slice(0, 10), today) > 30);

  return (
    <div className="screen">
      <header className="home-header">
        <h1>Mis finanzas</h1>
        <Link to="/ajustes" className="link-quiet">Copia y Excel</Link>
      </header>

      <section className="hero" aria-label="Patrimonio">
        <span className="hero-label">Patrimonio</span>
        <Money cents={nw.total} className="hero-amount total" />
        <dl className="hero-split">
          <div><dt>Disponible</dt><dd><Money cents={nw.liquid} /></dd></div>
          <div><dt>Ahorro</dt><dd><Money cents={nw.savings} /></dd></div>
          <div><dt>Invertido</dt><dd><Money cents={nw.investments} /></dd></div>
        </dl>
      </section>

      <section className="panel" aria-label="Este mes">
        <div className="panel-head">
          <h2>{formatMonth(month)}</h2>
          <Link to="/movimientos" className="link-quiet">Ver mes</Link>
        </div>
        <dl className="month-grid">
          <div><dt>Ingresos</dt><dd><Money cents={summary.income} tone="income" /></dd></div>
          <div><dt>Gastos</dt><dd><Money cents={summary.expense} tone="expense" /></dd></div>
          <div className="month-net">
            <dt>Ahorrado este mes</dt>
            <dd>
              <Money cents={summary.net} tone="auto" signed className="total" />
              {summary.savingsRate !== null && (
                <span className="rate">{Math.round(summary.savingsRate * 100)} % de lo ingresado</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {needsBackup && (
        <Link to="/ajustes" className="nudge">
          Tus datos solo están en este móvil. {lastBackup ? 'Hace más de un mes de tu última copia.' : 'Aún no has guardado ninguna copia.'} Guarda una ahora.
        </Link>
      )}

      {upcoming.length > 0 && (
        <section className="panel" aria-label="Próximos cobros">
          <div className="panel-head">
            <h2>Próximos cobros</h2>
            <Link to="/suscripciones" className="link-quiet">Todas</Link>
          </div>
          <UpcomingList subs={upcoming} today={today} />
        </section>
      )}

      {summary.expenseByCategory.length > 0 && (
        <section className="panel" aria-label="En qué se va el dinero">
          <div className="panel-head">
            <h2>En qué se va el dinero</h2>
          </div>
          <CategoryBars items={summary.expenseByCategory.slice(0, 5)} total={summary.expense} tone="expense" />
        </section>
      )}

      <section className="panel" aria-label="Últimos movimientos">
        <div className="panel-head">
          <h2>Últimos movimientos</h2>
          {recent.length > 0 && <Link to="/movimientos" className="link-quiet">Todos</Link>}
        </div>
        {recent.length === 0 ? (
          <p className="muted">Aún no hay movimientos. Toca + para apuntar el primero.</p>
        ) : (
          <ul className="tx-list">
            {recent.map((t) => <TransactionRow key={t.id} tx={t} accountName={accountName} />)}
          </ul>
        )}
      </section>
    </div>
  );
}
