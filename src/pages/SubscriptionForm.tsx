import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MoneyInput } from '../components/MoneyInput';
import { Chips, DeleteButton, Errors, Field, Loading, PageHeader, Segmented } from '../components/ui';
import { repo } from '../data/repository';
import { EXPENSE_CATEGORIES } from '../domain/categories';
import { todayIso } from '../domain/dates';
import { PERIOD_LABELS } from '../domain/labels';
import { centsToInput, parseMoney } from '../domain/money';
import type { Account, Subscription, SubscriptionPeriod } from '../domain/types';
import { validateSubscription } from '../domain/validation';
import { useFinanceData } from '../hooks/useFinanceData';

export function SubscriptionForm() {
  const { id } = useParams();
  const data = useFinanceData();
  if (!data) return <Loading />;
  const existing = id ? data.subscriptions.find((s) => s.id === id) : undefined;
  if (id && !existing) return <div className="screen"><PageHeader title="Suscripción" back /><p className="muted">Esta suscripción ya no existe.</p></div>;
  return <SubscriptionEditor key={id ?? 'new'} existing={existing} accounts={data.accounts} />;
}

const periods = Object.entries(PERIOD_LABELS).map(([value, label]) => ({ value: value as SubscriptionPeriod, label }));

function SubscriptionEditor({ existing, accounts }: { existing?: Subscription; accounts: Account[] }) {
  const navigate = useNavigate();
  const active = accounts.filter((a) => !a.archived || a.id === existing?.accountId);
  const [name, setName] = useState(existing?.name ?? '');
  const [amount, setAmount] = useState(existing ? centsToInput(existing.amount) : '');
  const [period, setPeriod] = useState<SubscriptionPeriod>(existing?.period ?? 'monthly');
  const [nextCharge, setNextCharge] = useState(existing?.nextCharge ?? todayIso());
  const [category, setCategory] = useState(existing?.category ?? 'subscriptions');
  const [accountId, setAccountId] = useState(existing?.accountId ?? active[0]?.id ?? '');
  const [isActive, setIsActive] = useState(existing?.active ?? true);
  const [errors, setErrors] = useState<string[]>([]);

  const save = async () => {
    const cents = parseMoney(amount);
    const draft = { name: name.trim(), amount: cents ?? 0, period, nextCharge, category, accountId, active: isActive };
    const problems = cents === null ? ['Escribe un importe válido.'] : validateSubscription(draft, new Set(active.map((a) => a.id)));
    setErrors(problems);
    if (problems.length > 0) return;
    await repo.saveSubscription({ ...draft, id: existing?.id });
    navigate(-1);
  };

  const remove = async () => {
    if (!existing) return;
    await repo.deleteSubscription(existing.id);
    navigate(-1);
  };

  return (
    <div className="screen form-screen">
      <PageHeader title={existing ? 'Editar suscripción' : 'Nueva suscripción'} back />
      <Field label="Nombre">
        <input type="text" value={name} placeholder="Netflix, gimnasio, seguro…" onChange={(e) => setName(e.target.value)} autoFocus={!existing} />
      </Field>
      <MoneyInput label="Importe de cada cobro" value={amount} onChange={setAmount} />
      <div className="field">
        <span className="field-label">Cada cuánto</span>
        <Segmented label="Periodicidad" value={period} onChange={setPeriod} choices={periods} />
      </div>
      <Field label="Próximo cobro">
        <input type="date" value={nextCharge} onChange={(e) => e.target.value && setNextCharge(e.target.value)} />
      </Field>
      <div className="field">
        <span className="field-label">Categoría</span>
        <Chips label="Categoría" value={category} onChange={setCategory} choices={EXPENSE_CATEGORIES.map((c) => ({ value: c.id, label: `${c.icon} ${c.label}` }))} />
      </div>
      {active.length > 1 && (
        <div className="field">
          <span className="field-label">Se cobra en</span>
          <Chips label="Cuenta" value={accountId} onChange={setAccountId} choices={active.map((a) => ({ value: a.id, label: a.name }))} />
        </div>
      )}
      {existing && (
        <div className="field">
          <span className="field-label">Estado</span>
          <Segmented<'on' | 'off'> label="Estado" value={isActive ? 'on' : 'off'} onChange={(v) => setIsActive(v === 'on')} choices={[{ value: 'on', label: 'Activa' }, { value: 'off', label: 'Pausada / cancelada' }]} />
        </div>
      )}
      <Errors errors={errors} />
      <div className="form-actions">
        <button type="button" className="btn btn-primary" onClick={save}>{existing ? 'Guardar cambios' : 'Guardar'}</button>
        {existing && (
          <>
            <button type="button" className="btn btn-secondary" onClick={async () => { await repo.skipCharge(existing.id); navigate(-1); }}>
              Saltar este cobro
            </button>
            <DeleteButton onConfirm={remove} label="Borrar suscripción" />
          </>
        )}
      </div>
      {existing && <p className="muted small">Borrar la suscripción no borra los cobros que ya apuntaste.</p>}
    </div>
  );
}
