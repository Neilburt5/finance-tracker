import { Link } from 'react-router-dom';
import { Loading, Money, PageHeader } from '../components/ui';
import { accountBalances, investmentGain, investmentTotals, netWorth } from '../domain/balances';
import { formatDayShort } from '../domain/dates';
import { ACCOUNT_KIND_LABELS, INVESTMENT_KIND_LABELS } from '../domain/labels';
import { useFinanceData } from '../hooks/useFinanceData';

const pct = (ratio: number | null) => (ratio === null ? '' : `${ratio >= 0 ? '+' : '−'}${Math.abs(ratio * 100).toFixed(1).replace('.', ',')} %`);

export function Wealth() {
  const data = useFinanceData();
  if (!data) return <Loading />;
  const balances = accountBalances(data.accounts, data.transactions);
  const nw = netWorth(data.accounts, data.transactions, data.investments);
  const inv = investmentTotals(data.investments);
  const visible = data.accounts.filter((a) => !a.archived);
  const archived = data.accounts.filter((a) => a.archived);

  return (
    <div className="screen">
      <PageHeader title="Patrimonio" />

      <section className="hero compact" aria-label="Patrimonio total">
        <span className="hero-label">Todo lo que tienes</span>
        <Money cents={nw.total} className="hero-amount total" />
      </section>

      <section className="panel" aria-label="Cuentas">
        <div className="panel-head">
          <h2>Cuentas</h2>
          <Link to="/cuenta/nueva" className="btn-small">Añadir</Link>
        </div>
        <ul className="plain-list">
          {visible.map((a) => (
            <li key={a.id}>
              <Link to={`/cuenta/${a.id}`} className="plain-row">
                <span>{a.name}<span className="tx-sub">{ACCOUNT_KIND_LABELS[a.kind]}</span></span>
                <Money cents={balances.get(a.id) ?? 0} tone={(balances.get(a.id) ?? 0) < 0 ? 'expense' : 'plain'} />
              </Link>
            </li>
          ))}
        </ul>
        <p className="muted small">El saldo es el saldo inicial más todo lo que apuntas. Para pasar dinero a ahorro, usa una transferencia.</p>
      </section>

      <section className="panel" aria-label="Inversiones">
        <div className="panel-head">
          <h2>Inversiones</h2>
          <Link to="/inversion/nueva" className="btn-small">Añadir</Link>
        </div>
        {data.investments.length === 0 ? (
          <p className="muted">Apunta tus fondos, ETFs, acciones o cripto con lo que has aportado y lo que valen hoy.</p>
        ) : (
          <>
            <dl className="strip">
              <div><dt>Aportado</dt><dd><Money cents={inv.invested} /></dd></div>
              <div><dt>Vale hoy</dt><dd><Money cents={inv.value} /></dd></div>
              <div><dt>Resultado</dt><dd><Money cents={inv.gain} tone="auto" signed /><span className="rate">{pct(inv.gainRatio)}</span></dd></div>
            </dl>
            <ul className="plain-list">
              {data.investments.map((i) => {
                const g = investmentGain(i);
                return (
                  <li key={i.id}>
                    <Link to={`/inversion/${i.id}`} className="plain-row">
                      <span>
                        {i.name}
                        <span className="tx-sub">{INVESTMENT_KIND_LABELS[i.kind]} · valorado el {formatDayShort(i.valuedOn)}</span>
                      </span>
                      <span className="right">
                        <Money cents={i.value} />
                        <span className={`rate tone-${g.gain > 0 ? 'income' : g.gain < 0 ? 'expense' : 'plain'}`}>{pct(g.gainRatio)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {archived.length > 0 && (
        <section className="panel" aria-label="Cuentas archivadas">
          <div className="panel-head"><h2>Archivadas</h2></div>
          <ul className="plain-list">
            {archived.map((a) => (
              <li key={a.id}>
                <Link to={`/cuenta/${a.id}`} className="plain-row muted-row">
                  <span>{a.name}</span>
                  <Money cents={balances.get(a.id) ?? 0} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
