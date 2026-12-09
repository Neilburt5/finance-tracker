import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MoneyInput } from '../components/MoneyInput';
import { DeleteButton, Errors, Field, Loading, PageHeader, Segmented } from '../components/ui';
import { repo } from '../data/repository';
import { todayIso } from '../domain/dates';
import { INVESTMENT_KIND_LABELS } from '../domain/labels';
import { centsToInput, formatMoney, parseMoney } from '../domain/money';
import type { Investment, InvestmentKind } from '../domain/types';
import { validateInvestment } from '../domain/validation';
import { useFinanceData } from '../hooks/useFinanceData';

const kinds = Object.entries(INVESTMENT_KIND_LABELS).map(([value, label]) => ({ value: value as InvestmentKind, label }));

export function InvestmentForm() {
  const { id } = useParams();
  const data = useFinanceData();
  if (!data) return <Loading />;
  const existing = id ? data.investments.find((i) => i.id === id) : undefined;
  if (id && !existing) return <div className="screen"><PageHeader title="Inversión" back /><p className="muted">Esta inversión ya no existe.</p></div>;
  return <InvestmentEditor key={id ?? 'new'} existing={existing} />;
}

function InvestmentEditor({ existing }: { existing?: Investment }) {
  const navigate = useNavigate();
  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<InvestmentKind>(existing?.kind ?? 'etf');
  const [invested, setInvested] = useState(existing ? centsToInput(existing.invested) : '');
  const [value, setValue] = useState(existing ? centsToInput(existing.value) : '');
  const [contribution, setContribution] = useState('');
  const [note, setNote] = useState(existing?.note ?? '');
  const [errors, setErrors] = useState<string[]>([]);

  const save = async () => {
    const inv = parseMoney(invested || '0');
    const val = value.trim() === '' ? inv : parseMoney(value);
    const extra = contribution.trim() === '' ? 0 : parseMoney(contribution);
    if (inv === null || val === null || extra === null) {
      setErrors(['Revisa los importes: escribe números como 1.500,00.']);
      return;
    }
    // A new contribution adds to both what you put in and what it is worth now.
    const draft = { name: name.trim(), kind, invested: inv + extra, value: val + extra, note: note.trim() };
    const problems = validateInvestment(draft);
    setErrors(problems);
    if (problems.length > 0) return;
    const valueChanged = !existing || draft.value !== existing.value || draft.invested !== existing.invested;
    await repo.saveInvestment({ ...draft, valuedOn: valueChanged ? todayIso() : existing.valuedOn, id: existing?.id });
    navigate(-1);
  };

  const remove = async () => {
    if (!existing) return;
    await repo.deleteInvestment(existing.id);
    navigate(-1);
  };

  return (
    <div className="screen form-screen">
      <PageHeader title={existing ? 'Editar inversión' : 'Nueva inversión'} back />
      <Field label="Nombre">
        <input type="text" value={name} placeholder="Vanguard Global, Bitcoin, Apple…" onChange={(e) => setName(e.target.value)} autoFocus={!existing} />
      </Field>
      <div className="field">
        <span className="field-label">Tipo</span>
        <Segmented label="Tipo de inversión" value={kind} onChange={setKind} choices={kinds} />
      </div>
      <MoneyInput label="Total aportado" value={invested} onChange={setInvested} />
      <MoneyInput label="Valor actual" value={value} onChange={setValue} />
      {existing && (
        <>
          <MoneyInput label="Nueva aportación (opcional)" value={contribution} onChange={setContribution} />
          <p className="muted small">Se suma a lo aportado y al valor actual. Ahora: aportado {formatMoney(existing.invested)}, vale {formatMoney(existing.value)}.</p>
        </>
      )}
      <Field label="Nota (opcional)">
        <input type="text" value={note} placeholder="Bróker, ISIN…" onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Errors errors={errors} />
      <div className="form-actions">
        <button type="button" className="btn btn-primary" onClick={save}>{existing ? 'Guardar cambios' : 'Guardar'}</button>
        {existing && <DeleteButton onConfirm={remove} label="Borrar inversión" />}
      </div>
    </div>
  );
}
