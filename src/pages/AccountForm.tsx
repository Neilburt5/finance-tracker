import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MoneyInput } from '../components/MoneyInput';
import { DeleteButton, Errors, Field, Loading, Money, PageHeader, Segmented } from '../components/ui';
import { repo } from '../data/repository';
import { accountBalances } from '../domain/balances';
import { ACCOUNT_KIND_LABELS } from '../domain/labels';
import { centsToInput, parseMoney } from '../domain/money';
import type { Account, AccountKind } from '../domain/types';
import { validateAccount } from '../domain/validation';
import { useFinanceData } from '../hooks/useFinanceData';

const kinds = Object.entries(ACCOUNT_KIND_LABELS).map(([value, label]) => ({ value: value as AccountKind, label }));

export function AccountForm() {
  const { id } = useParams();
  const data = useFinanceData();
  if (!data) return <Loading />;
  const existing = id ? data.accounts.find((a) => a.id === id) : undefined;
  if (id && !existing) return <div className="screen"><PageHeader title="Cuenta" back /><p className="muted">Esta cuenta ya no existe.</p></div>;
  const balance = existing ? accountBalances([existing], data.transactions).get(existing.id) ?? 0 : null;
  const isLastActive = !!existing && data.accounts.filter((a) => !a.archived).length === 1 && !existing.archived;
  return <AccountEditor key={id ?? 'new'} existing={existing} balance={balance} isLastActive={isLastActive} />;
}

function AccountEditor({ existing, balance, isLastActive }: { existing?: Account; balance: number | null; isLastActive: boolean }) {
  const navigate = useNavigate();
  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<AccountKind>(existing?.kind ?? 'checking');
  const [opening, setOpening] = useState(existing ? centsToInput(existing.openingBalance) : '');
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const save = async () => {
    const cents = opening.trim() === '' ? 0 : parseMoney(opening, true);
    const draft = { name: name.trim(), kind, openingBalance: cents ?? 0, archived: existing?.archived ?? false };
    const problems = cents === null ? ['Escribe un saldo válido, por ejemplo 1.250,00.'] : validateAccount(draft);
    setErrors(problems);
    if (problems.length > 0) return;
    await repo.saveAccount({ ...draft, id: existing?.id });
    navigate(-1);
  };

  const remove = async () => {
    if (!existing) return;
    const result = await repo.deleteOrArchiveAccount(existing.id);
    if (result === 'archived') setMessage('Tiene movimientos, así que la he archivado: deja de aparecer al apuntar, pero su historial se conserva.');
    else navigate(-1);
  };

  return (
    <div className="screen form-screen">
      <PageHeader title={existing ? 'Editar cuenta' : 'Nueva cuenta'} back />
      {balance !== null && (
        <section className="hero compact"><span className="hero-label">Saldo actual</span><Money cents={balance} className="hero-amount" /></section>
      )}
      <Field label="Nombre">
        <input type="text" value={name} placeholder="BBVA, ING Naranja, Efectivo…" onChange={(e) => setName(e.target.value)} autoFocus={!existing} />
      </Field>
      <div className="field">
        <span className="field-label">Tipo</span>
        <Segmented label="Tipo de cuenta" value={kind} onChange={setKind} choices={kinds} />
      </div>
      <MoneyInput label="Saldo antes de empezar a apuntar" value={opening} onChange={setOpening} />
      <p className="muted small">Pon lo que tenía la cuenta el día que empezaste a usar la app. A partir de ahí, el saldo se calcula solo.</p>
      <Errors errors={errors} />
      {message && <p className="notice">{message}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-primary" onClick={save}>{existing ? 'Guardar cambios' : 'Crear cuenta'}</button>
        {existing?.archived && (
          <button type="button" className="btn btn-secondary" onClick={async () => { await repo.saveAccount({ ...existing, archived: false }); navigate(-1); }}>
            Recuperar cuenta
          </button>
        )}
        {existing && !existing.archived && !isLastActive && <DeleteButton onConfirm={remove} label="Borrar cuenta" />}
      </div>
    </div>
  );
}
