export interface DiagnosticLogEntry {
  timestamp: string;
  source: string;
  message: string;
  details?: Record<string, unknown>;
}

type Listener = (entries: DiagnosticLogEntry[]) => void;

const MAX_ENTRIES = 400;
let entries: DiagnosticLogEntry[] = [];
const listeners = new Set<Listener>();

function emit(): void {
  const snapshot = [...entries];
  for (const listener of listeners) {
    listener(snapshot);
  }
}

export function appendDiagnosticLog(
  source: string,
  message: string,
  details?: Record<string, unknown>,
): void {
  const entry: DiagnosticLogEntry = {
    timestamp: new Date().toISOString(),
    source,
    message,
    details,
  };

  entries.push(entry);
  if (entries.length > MAX_ENTRIES) {
    entries = entries.slice(entries.length - MAX_ENTRIES);
  }
  emit();
}

export function getDiagnosticLogs(): DiagnosticLogEntry[] {
  return [...entries];
}

export function clearDiagnosticLogs(): void {
  entries = [];
  emit();
}

export function subscribeDiagnosticLogs(listener: Listener): () => void {
  listeners.add(listener);
  listener([...entries]);
  return () => {
    listeners.delete(listener);
  };
}