import { buildBackup, type BackupData } from '../domain/backup';
import { todayIso } from '../domain/dates';

const LAST_BACKUP_KEY = 'finance-tracker:lastBackup';

export function backupFilename(now: Date = new Date()): string {
  return `mis-finanzas-copia-${todayIso(now)}.json`;
}

export function buildBackupBlob(data: BackupData): Blob {
  return new Blob([JSON.stringify(buildBackup(data), null, 2)], { type: 'application/json' });
}

export function readLastBackup(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export function markBackupDone(now: Date = new Date()): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, now.toISOString());
  } catch {
    // Storage may be unavailable (private mode); the backup itself still worked.
  }
}
