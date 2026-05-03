// src/obsidian-board-design/components/BoardView.tsx

import React from 'react';
import { useShallow } from 'zustand/shallow';
import { useBoardStore, selectFilteredTasks } from '../store/boardStore';
import type { Task, TaskStatus } from '../types/task';
import {
  clearDiagnosticLogs,
  getDiagnosticLogs,
  subscribeDiagnosticLogs,
  type DiagnosticLogEntry,
} from '../services/diagnosticLog';
import { Column } from './Column';
import { TaskModal } from './TaskModal';
import { FilterBar } from './FilterBar';

const COLUMNS: TaskStatus[] = ['Backlog', 'To Do', 'In Progress', 'Done', 'Blocked'];

interface BoardViewProps {
  onMoveTask: (id: string, newStatus: TaskStatus) => void;
  onOpenTask: (id: string) => void;
  onCreateTask: () => void;
  onSaveNewTask: (partial: Partial<Task>) => Promise<void>;
  onArchiveTask: (id: string) => void;
  onCopyReport: () => void;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="dev-board-error">
          <p>Something went wrong loading the board.</p>
          <p className="dev-board-error__message">{this.state.errorMessage}</p>
          <button
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function BoardView({ onMoveTask, onOpenTask, onCreateTask, onSaveNewTask, onArchiveTask, onCopyReport }: BoardViewProps) {
  const allTasks = useBoardStore(useShallow(selectFilteredTasks));
  const modalTaskId = useBoardStore((s) => s.modalTaskId);
  const error = useBoardStore((s) => s.error);
  const isLoading = useBoardStore((s) => s.isLoading);
  const closeModal = useBoardStore((s) => s.closeModal);
  const [showDiagnostics, setShowDiagnostics] = React.useState(false);
  const [diagnosticLogs, setDiagnosticLogs] = React.useState<DiagnosticLogEntry[]>(() => getDiagnosticLogs());
  const [copyLabel, setCopyLabel] = React.useState('Copy Logs');
  const logsEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    return subscribeDiagnosticLogs((entries) => {
      setDiagnosticLogs(entries);
    });
  }, []);

  React.useEffect(() => {
    if (showDiagnostics && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [diagnosticLogs, showDiagnostics]);

  const handleCopyLogs = () => {
    const text = diagnosticLogs
      .map((e) => {
        const details = e.details ? ' ' + JSON.stringify(e.details) : '';
        return `[${e.timestamp}] [${e.source}] ${e.message}${details}`;
      })
      .join('\n');
    void navigator.clipboard.writeText(text).then(() => {
      setCopyLabel('Copied!');
      setTimeout(() => setCopyLabel('Copy Logs'), 2000);
    }).catch(() => {
      setCopyLabel('Failed');
      setTimeout(() => setCopyLabel('Copy Logs'), 2000);
    });
  };

  const getColumnTasks = (status: TaskStatus): Task[] =>
    allTasks.filter((t) => t.status === status);

  return (
    <ErrorBoundary>
      <div className="dev-board">
        <div className="dev-board__toolbar">
          <button className="dev-board__btn dev-board__btn--primary" onClick={onCreateTask}>
            + New Task
          </button>
          <button className="dev-board__btn" onClick={onCopyReport}>
            Copy Mermaid Report
          </button>
          <button className="dev-board__btn" onClick={() => setShowDiagnostics((v) => !v)}>
            {showDiagnostics ? 'Hide Diagnostics' : 'Diagnostics'}
          </button>
          {showDiagnostics && (
            <>
              <button className="dev-board__btn dev-board__btn--ghost" onClick={handleCopyLogs}>
                {copyLabel}
              </button>
              <button className="dev-board__btn dev-board__btn--ghost" onClick={clearDiagnosticLogs}>
                Clear Logs
              </button>
            </>
          )}
        </div>

        {showDiagnostics && (
          <div className="dev-board__diagnostics" role="region" aria-label="Diagnostics logs">
            <div className="dev-board__diagnostics-header">
              <strong>Diagnostics</strong>
              <span>{diagnosticLogs.length} entries</span>
            </div>
            <div className="dev-board__diagnostics-list">
              {diagnosticLogs.length === 0 ? (
                <div className="dev-board__diagnostics-empty">No logs yet.</div>
              ) : (
                diagnosticLogs.map((entry, idx) => (
                  <div className="dev-board__diagnostics-entry" key={`${entry.timestamp}-${idx}`}>
                    <span className="dev-board__diagnostics-time">{entry.timestamp}</span>
                    <span className="dev-board__diagnostics-source">[{entry.source}]</span>
                    <span className="dev-board__diagnostics-message">{entry.message}</span>
                    {entry.details && (
                      <pre className="dev-board__diagnostics-details">{JSON.stringify(entry.details, null, 2)}</pre>
                    )}
                  </div>
                ))
              )}
              <div ref={logsEndRef} />
            </div>
          </div>
        )}

        <FilterBar />

        {error && (
          <div className="dev-board-error dev-board-error--banner">
            {error}
          </div>
        )}

        {isLoading && (
          <div className="dev-board__loading">Loading tasks…</div>
        )}

        <div className="dev-board__columns">
          {COLUMNS.map((status) => (
            <Column
              key={status}
              status={status}
              tasks={getColumnTasks(status)}
              onMoveTask={onMoveTask}
              onOpenTask={onOpenTask}
              onArchiveTask={onArchiveTask}
            />
          ))}
        </div>

        {modalTaskId !== undefined && (
          <TaskModal
            taskId={modalTaskId}
            onClose={closeModal}
            onCreate={onSaveNewTask}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
