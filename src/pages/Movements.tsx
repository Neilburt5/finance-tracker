import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CategoryBars } from '../components/CategoryBars';
import { TransactionRow } from '../components/TransactionRow';
import { Empty, Loading, Money, MonthSwitcher, PageHeader, Segmented } from '../components/ui';
import { formatDayLong } from '../domain/dates';
import { groupByDay, summarizeMonth, transactionsInMonth } from '../domain/monthly';
import { useAccountNames } from '../hooks/useAccountNames';
import { useFinanceData } from '../hooks/useFinanceData';
import { useMonthParam } from '../hooks/useMonthParam';

type View = 'list' | 'expense' | 'income';

export function Movements() {
  const data = useFinanceData();
  const [month, setMonth] = useMonthParam();
  const [view, setView] = useState<View>('list');
  const accountName = useAccountNames(data?.accounts);
  if (!data) return <Loading />;

  const summary = summarizeMonth(data.transactions, month);
  const groups = groupByDay(transactionsInMonth(data.transactions, month));

  return (
    <div className="screen">
      <PageHeader title="Movimientos" action={<Link to="/apple-pay" className="btn-small">Apple Pay</Link>} />
      <MonthSwitcher month={month} onChange={setMonth} />

      <dl className="strip">
        <div><dt>Ingresos</dt><dd><Money cents={summary.income} tone="income" /></dd></div>
        <div><dt>Gastos</dt><dd><Money cents={summary.expense} tone="expense" /></dd></div>
        <div><dt>Neto</dt><dd><Money cents={summary.net} tone="auto" signed /></dd></div>
      </dl>

      <Segmented<View>
        label="Vista"
        value={view}
        onChange={setView}
        choices={[
          { value: 'list', label: 'Lista' },
          { value: 'expense', label: 'Gastos' },
          { value: 'income', label: 'Ingresos' },
        ]}
      />

      {view === 'list' &&
        (groups.length === 0 ? (
          <Empty text="No hay movimientos este mes." to="/nuevo" cta="Apuntar un movimiento" />
        ) : (
          groups.map((g) => (
            <section key={g.date} className="day-group">
              <h2 className="day-title">{formatDayLong(g.date)}</h2>
              <ul className="tx-list">
                {g.transactions.map((t) => <TransactionRow key={t.id} tx={t} accountName={accountName} />)}
              </ul>
            </section>
          ))
        ))}

      {view === 'expense' &&
        (summary.expenseByCategory.length === 0 ? (
          <Empty text="Ningún gasto este mes." />
        ) : (
          <section className="panel"><CategoryBars items={summary.expenseByCategory} total={summary.expense} tone="expense" /></section>
        ))}

      {view === 'income' &&
        (summary.incomeByCategory.length === 0 ? (
          <Empty text="Ningún ingreso este mes." />
        ) : (
          <section className="panel"><CategoryBars items={summary.incomeByCategory} total={summary.income} tone="income" /></section>
        ))}
    </div>
  );
}
