// src/obsidian-board-design/validation/validateStateTransition.ts
// Layer 3 — State-transition validation: allowed moves, parent/children guards

import type { Task, TaskStatus } from '../types/task';
import type { ValidationResult, ValidationError } from '../types/validation';

const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  'Backlog':     ['To Do', 'Blocked'],
  'To Do':       ['In Progress', 'Backlog', 'Blocked'],
  'In Progress': ['Done', 'Blocked', 'To Do'],
  'Blocked':     ['To Do', 'In Progress'],
  'Done':        ['Backlog'], // Archive is handled by ArchiveService, not status
};

export function validateStateTransition(
  task: Task,
  newStatus: TaskStatus,
  allTasks: Task[],
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  const allowed = ALLOWED_TRANSITIONS[task.status];
  if (!allowed) {
    errors.push({
      field: 'status',
      message: `Task "${task.id}" has unknown current status "${task.status}"`,
      severity: 'error',
    });
    return { valid: false, errors, warnings };
  }

  if (!allowed.includes(newStatus)) {
    errors.push({
      field: 'status',
      message: `Transition from "${task.status}" to "${newStatus}" is not allowed. Allowed targets: ${allowed.join(', ')}`,
      severity: 'error',
    });
  }

  // Block Done if any child is not Done
  if (newStatus === 'Done' && task.childIds.length > 0) {
    const pendingChildren = task.childIds.filter((childId) => {
      const child = allTasks.find((t) => t.id === childId);
      return child && child.status !== 'Done';
    });

    if (pendingChildren.length > 0) {
      errors.push({
        field: 'children',
        message: `Cannot mark "${task.id}" as Done — ${pendingChildren.length} child task(s) are still pending: ${pendingChildren.join(', ')}`,
        severity: 'error',
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
