import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui';
import { repo } from '../data/repository';
import { parseBackup } from '../domain/backup';
import { backupFilename, buildBackupBlob, markBackupDone, readLastBackup } from '../services/backupFile';
import { buildWorkbookBlob, EXPORT_FILENAME } from '../services/excelExport';
import { shareFile } from '../services/shareFile';

const outcomeText = { shared: 'Listo.', downloaded: 'Descargado.', cancelled: 'Cancelado.' } as const;

export function Settings() {
  const [message, setMessage] = useState<string | null>(null);
  const [lastBackup, setLastBackup] = useState(readLastBackup());
  const fileInput = useRef<HTMLInputElement>(null);

  // iOS only opens the share sheet while the tap is fresh, so the data is read first
  // and shareFile is called right after, with nothing slow in between.
  const exportExcel = async () => {
    const data = await repo.exportAll();
    const outcome = await shareFile(buildWorkbookBlob(data), EXPORT_FILENAME);
    setMessage(outcomeText[outcome]);
  };

  const backup = async () => {
    const data = await repo.exportAll();
    const outcome = await shareFile(buildBackupBlob(data), backupFilename());
    if (outcome !== 'cancelled') {
      markBackupDone();
      setLastBackup(readLastBackup());
    }
    setMessage(outcome === 'cancelled' ? 'Copia cancelada.' : 'Copia guardada. Guárdala en Archivos o iCloud Drive.');
  };

  const restore = async (file: File) => {
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) {
      setMessage(parsed.error);
      return;
    }
    const { added, skipped } = await repo.importBackup(parsed.data);
    setMessage(`Restaurado: ${added} registros añadidos${skipped ? `, ${skipped} ya estaban` : ''}.`);
  };

  return (
    <div className="screen">
      <PageHeader title="Copia y Excel" back />

      <section className="panel stack">
        <h2>Copia de seguridad</h2>
        <p className="muted">Tus datos solo viven en este móvil. Guarda una copia de vez en cuando por si cambias de móvil o borras la app.</p>
        <p className="small">{lastBackup ? `Última copia: ${new Date(lastBackup).toLocaleDateString('es-ES')}` : 'Aún no has guardado ninguna copia.'}</p>
        <button type="button" className="btn btn-primary" onClick={backup}>Guardar copia</button>
        <button type="button" className="btn btn-secondary" onClick={() => fileInput.current?.click()}>Restaurar una copia</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void restore(file);
            e.target.value = '';
          }}
        />
        <p className="muted small">Restaurar solo añade lo que falta: nunca borra ni sobrescribe lo que ya tienes.</p>
      </section>

      <section className="panel stack">
        <h2>Excel</h2>
        <p className="muted">Un archivo con cuatro hojas: movimientos, cuentas, suscripciones e inversiones. Una fila por registro, listo para tablas dinámicas.</p>
        <button type="button" className="btn btn-secondary" onClick={exportExcel}>Exportar a Excel</button>
      </section>

      <section className="panel stack">
        <h2>Apple Pay</h2>
        <p className="muted">Importa los pagos que el atajo del iPhone va guardando.</p>
        <Link to="/apple-pay" className="btn btn-secondary">Importar pagos de Apple Pay</Link>
      </section>

      {message && <p className="notice" role="status">{message}</p>}

      <p className="build">Versión {new Date(__BUILD_TIME__).toLocaleString('es-ES')}</p>
    </div>
  );
}
