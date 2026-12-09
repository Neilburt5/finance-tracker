import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MoneyInput } from '../components/MoneyInput';
import { Chips, DeleteButton, Errors, Field, Loading, PageHeader, Segmented } from '../components/ui';
import { repo } from '../data/repository';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../domain/categories';
import { addDays, todayIso } from '../domain/dates';
import { centsToInput, parseMoney } from '../domain/money';
import type { Account, Transaction, TransactionType } from '../domain/types';
import { validateTransaction } from '../domain/validation';
import { useFinanceData } from '../hooks/useFinanceData';

export function TransactionForm() {
  const { id } = useParams();
  const data = useFinanceData();
  if (!data) return <Loading />;
  const existing = id ? data.transactions.find((t) => t.id === id) : undefined;
  if (id && !existing) return <div className="screen"><PageHeader title="Movimiento" back /><p className="muted">Este movimiento ya no existe.</p></div>;
  // key: remount when switching between movements so the form state resets.
  return <TransactionEditor key={id ?? 'new'} existing={existing} accounts={data.accounts} />;
}

function TransactionEditor({ existing, accounts }: { existing?: Transaction; accounts: Account[] }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const active = accounts.filter((a) => !a.archived || a.id === existing?.accountId || a.id === existing?.toAccountId);
  const initialType = (existing?.type ?? (params.get('tipo') as TransactionType | null)) || 'expense';

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState(existing ? centsToInput(existing.amount) : '');
  const [category, setCategory] = useState<string | null>(existing?.category ?? null);
  const [accountId, setAccountId] = useState(existing?.accountId ?? active[0]?.id ?? '');
  const [toAccountId, setToAccountId] = useState<string | null>(
    existing?.toAccountId ?? active.find((a) => a.id !== (existing?.accountId ?? active[0]?.id))?.id ?? null,
  );
  const [date, setDate] = useState(existing?.date ?? todayIso());
  const [note, setNote] = useState(existing?.note ?? '');
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const today = todayIso();
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const changeType = (next: TransactionType) => {
    setType(next);
    if (next !== type) setCategory(null);
  };

  const save = async () => {
    const cents = parseMoney(amount);
    const draft = { type, amount: cents ?? 0, date, accountId, toAccountId, category, note };
    const problems = cents === null ? ['Escribe un importe válido, por ejemplo 12,50.'] : validateTransaction(draft, new Set(active.map((a) => a.id)));
    setErrors(problems);
    if (problems.length > 0) return;
    setSaving(true);
    try {
      await repo.saveTransaction({ ...draft, id: existing?.id });
      navigate(-1);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'No se pudo guardar.']);
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    await repo.deleteTransaction(existing.id);
    navigate(-1);
  };

  const accountChoices = active.map((a) => ({ value: a.id, label: a.name }));

  return (
    <div className="screen form-screen">
      <PageHeader title={existing ? 'Editar movimiento' : 'Nuevo movimiento'} back />

      <Segmented<TransactionType>
        label="Tipo"
        value={type}
        onChange={changeType}
        choices={[
          { value: 'expense', label: 'Gasto' },
          { value: 'income', label: 'Ingreso' },
          { value: 'transfer', label: 'Transferencia' },
        ]}
      />

      <MoneyInput label="Importe" value={amount} onChange={setAmount} autoFocus={!existing} big />

      {type !== 'transfer' && (
        <div className="field">
          <span className="field-label">Categoría</span>
          <div className="cat-grid" role="group" aria-label="Categoría">
            {categories.map((c) => (
              <button key={c.id} type="button" className="cat" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>
                <span aria-hidden="true" className="cat-icon">{c.icon}</span>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {(active.length > 1 || type === 'transfer') && (
        <div className="field">
          <span className="field-label">{type === 'transfer' ? 'Desde' : 'Cuenta'}</span>
          <Chips label="Cuenta" value={accountId} onChange={setAccountId} choices={accountChoices} />
        </div>
      )}

      {type === 'transfer' && (
        <div className="field">
          <span className="field-label">Hacia</span>
          {active.length < 2 ? (
            <p className="muted">Necesitas al menos dos cuentas. Crea otra en Patrimonio.</p>
          ) : (
            <Chips label="Cuenta destino" value={toAccountId} onChange={setToAccountId} choices={accountChoices.filter((c) => c.value !== accountId)} />
          )}
        </div>
      )}

      <div className="field">
        <span className="field-label">Fecha</span>
        <div className="date-row">
          <Chips<string>
            label="Fecha rápida"
            value={date === today ? 'today' : date === addDays(today, -1) ? 'yesterday' : null}
            onChange={(v) => setDate(v === 'today' ? today : addDays(today, -1))}
            choices={[
              { value: 'today', label: 'Hoy' },
              { value: 'yesterday', label: 'Ayer' },
            ]}
          />
          <input type="date" value={date} max="2100-12-31" onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Otra fecha" />
        </div>
      </div>

      <Field label="Nota (opcional)">
        <input type="text" value={note} maxLength={200} placeholder={type === 'expense' ? 'Mercadona, cena con…' : ''} onChange={(e) => setNote(e.target.value)} />
      </Field>

      <Errors errors={errors} />

      <div className="form-actions">
        <button type="button" className="btn btn-primary" disabled={saving} onClick={save}>
          {existing ? 'Guardar cambios' : 'Guardar'}
        </button>
        {existing && <DeleteButton onConfirm={remove} label="Borrar movimiento" />}
      </div>
    </div>
  );
}
