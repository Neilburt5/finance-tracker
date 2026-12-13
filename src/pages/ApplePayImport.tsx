import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Chips, Loading, Money, PageHeader } from '../components/ui';
import { repo } from '../data/repository';
import { parseApplePayFile, prettyMerchant, suggestCategory, type ApplePayItem } from '../domain/applePay';
import { EXPENSE_CATEGORIES } from '../domain/categories';
import { formatDayShort } from '../domain/dates';
import { formatMoney } from '../domain/money';
import { useFinanceData } from '../hooks/useFinanceData';

const ACCOUNT_KEY = 'finance-tracker:applePayAccount';

interface Row extends ApplePayItem {
  category: string;
  include: boolean;
}

interface Review {
  rows: Row[];
  alreadyImported: number;
  invalid: string[];
}

function readStoredAccount(): string | null {
  try {
    return localStorage.getItem(ACCOUNT_KEY);
  } catch {
    return null;
  }
}

export function ApplePayImport() {
  const data = useFinanceData();
  const fileInput = useRef<HTMLInputElement>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [accountId, setAccountId] = useState<string | null>(readStoredAccount());
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!data) return <Loading />;
  const active = data.accounts.filter((a) => !a.archived);
  const selectedAccount = active.find((a) => a.id === accountId)?.id ?? active.find((a) => a.kind === 'checking')?.id ?? active[0]?.id;

  const readFile = async (file: File) => {
    setMessage(null);
    const parsed = parseApplePayFile(await file.text());
    const done = await repo.importedKeys(parsed.items.map((i) => i.key));
    const rules = await repo.merchantRules();
    const rows = parsed.items
      .filter((i) => !done.has(i.key))
      .sort((a, b) => b.key.localeCompare(a.key))
      .map((i) => ({ ...i, category: suggestCategory(i.merchant, rules), include: true }));
    setReview({ rows, alreadyImported: parsed.items.length - rows.length, invalid: parsed.invalid });
    if (parsed.items.length === 0 && parsed.invalid.length === 0) setMessage('El archivo está vacío.');
  };

  const update = (key: string, patch: Partial<Row>) =>
    setReview((r) => (r ? { ...r, rows: r.rows.map((row) => (row.key === key ? { ...row, ...patch } : row)) } : r));

  // Changing one payment's category applies it to the other payments from the same merchant.
  const setCategory = (row: Row, category: string) =>
    setReview((r) =>
      r ? { ...r, rows: r.rows.map((x) => (x.key === row.key || x.merchant === row.merchant ? { ...x, category } : x)) } : r,
    );

  const chosen = review?.rows.filter((r) => r.include) ?? [];
  const total = chosen.reduce((s, r) => s + r.amount, 0);

  const doImport = async () => {
    if (!selectedAccount || chosen.length === 0) return;
    setBusy(true);
    try {
      const added = await repo.importApplePay(chosen, selectedAccount);
      try {
        localStorage.setItem(ACCOUNT_KEY, selectedAccount);
      } catch {
        // Not critical: the account just will not be preselected next time.
      }
      setReview(null);
      setMessage(`${added} ${added === 1 ? 'pago importado' : 'pagos importados'} (${formatMoney(total)}).`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'No se pudo importar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <PageHeader title="Pagos de Apple Pay" back />

      <section className="panel stack">
        <p className="muted">
          Un atajo del iPhone apunta cada pago con Apple Pay en un archivo. Aquí lo abres y la app añade solo los pagos nuevos, ya
          con su categoría.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => fileInput.current?.click()}>
          Abrir archivo de pagos
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="text/plain,.txt,.csv"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void readFile(file);
            e.target.value = '';
          }}
        />
        <p className="muted small">Está en Archivos → iCloud Drive → Atajos → applepay.txt</p>
      </section>

      {message && <p className="notice" role="status">{message}</p>}

      {review && (
        <>
          <p className="muted small">
            {review.rows.length} {review.rows.length === 1 ? 'pago nuevo' : 'pagos nuevos'}
            {review.alreadyImported > 0 && ` · ${review.alreadyImported} ya importados`}
            {review.invalid.length > 0 && ` · ${review.invalid.length} ${review.invalid.length === 1 ? 'línea que no se entiende' : 'líneas que no se entienden'}`}
          </p>

          {review.rows.length === 0 ? (
            <div className="empty"><p>No hay pagos nuevos desde la última vez.</p></div>
          ) : (
            <>
              {active.length > 1 && (
                <div className="field">
                  <span className="field-label">Se pagaron desde</span>
                  <Chips label="Cuenta" value={selectedAccount ?? null} onChange={setAccountId} choices={active.map((a) => ({ value: a.id, label: a.name }))} />
                </div>
              )}

              <section className="panel">
                <ul className="import-list">
                  {review.rows.map((row) => (
                    <li key={row.key} className={row.include ? '' : 'excluded'}>
                      <label className="import-check">
                        <input type="checkbox" checked={row.include} onChange={(e) => update(row.key, { include: e.target.checked })} />
                        <span className="import-main">
                          <span className="tx-title">{prettyMerchant(row.merchant)}</span>
                          <span className="tx-sub">{formatDayShort(row.date)}{row.card && ` · ${row.card}`}</span>
                        </span>
                        <Money cents={-row.amount} tone="expense" signed />
                      </label>
                      <select
                        className="import-cat"
                        value={row.category}
                        aria-label={`Categoría de ${row.merchant}`}
                        onChange={(e) => setCategory(row, e.target.value)}
                      >
                        {EXPENSE_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.icon} {c.label}</option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </section>

              <button type="button" className="btn btn-primary" disabled={busy || chosen.length === 0} onClick={doImport}>
                Importar {chosen.length} {chosen.length === 1 ? 'pago' : 'pagos'} · {formatMoney(total)}
              </button>
              <p className="muted small">La categoría que elijas para cada comercio se recuerda para la próxima vez.</p>
            </>
          )}

          {review.invalid.length > 0 && (
            <details className="panel">
              <summary>Líneas que no se entienden</summary>
              <ul className="raw-lines">
                {review.invalid.slice(0, 20).map((l) => <li key={l}><code>{l}</code></li>)}
              </ul>
              <p className="muted small">Revisa que el atajo escriba fecha|importe|comercio, como en el paso 4.</p>
            </details>
          )}
        </>
      )}

      <details className="panel setup" open={!review && !message}>
        <summary>Configurar el atajo (una sola vez)</summary>
        <ol className="steps">
          <li>Abre <b>Atajos</b> → pestaña <b>Automatización</b> → <b>+</b> → <b>Transacción</b> (en iOS 26 se llama <b>Wallet</b>).</li>
          <li>Marca tus tarjetas, elige <b>Ejecutar inmediatamente</b> → Siguiente → <b>Nueva automatización en blanco</b>.</li>
          <li>Añade la acción <b>Formatear fecha</b>: fecha <i>Fecha actual</i>, formato <b>ISO 8601</b>.</li>
          <li>
            Añade la acción <b>Texto</b> y escribe, usando variables y la barra <code>|</code> entre ellas:
            <br /><code>Fecha formateada|<wbr />Importe|<wbr />Comercio|<wbr />Tarjeta</code>
            <br /><span className="muted small">Importe, Comercio y Tarjeta salen de tocar la variable <i>Entrada del atajo</i> y elegir el campo. Si no ves Comercio, usa Nombre.</span>
          </li>
          <li>Añade <b>Añadir a archivo de texto</b>: archivo <code>applepay.txt</code>, carpeta <i>Atajos</i> de iCloud Drive, con <b>Crear nueva línea</b> activado.</li>
          <li>Paga algo con Apple Pay y vuelve aquí a abrir el archivo para comprobar que funciona.</li>
        </ol>
        <p className="muted small">
          Solo recoge pagos con Apple Pay. Recibos domiciliados, transferencias o pagos con la tarjeta física se apuntan a mano.
          No hace falta vaciar el archivo: lo ya importado nunca se duplica.
        </p>
        <p className="small"><b>¿No se crea el archivo?</b></p>
        <ul className="steps">
          <li>En la automatización tiene que estar marcado <b>Ejecutar inmediatamente</b> (no "Tras confirmar").</li>
          <li>Solo salta al pagar <b>acercando el iPhone o el reloj al datáfono</b>; las compras online con Apple Pay no la activan.</li>
          <li>Toca ▶ dentro de la automatización una vez: iOS pedirá permiso para escribir en el archivo. Acepta y vuelve a probar con un pago real.</li>
        </ul>
      </details>

      <Link to="/movimientos" className="btn btn-secondary">Ver movimientos</Link>
    </div>
  );
}
