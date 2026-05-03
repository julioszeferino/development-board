// src/obsidian-board-design/validation/validateBusinessRules.ts
// Layer 2 — Business rules: domain logic, referential integrity, date ordering

import type { Task } from '../types/task';
import type { ValidationResult, ValidationError } from '../types/validation';

export function validateBusinessRules(task: Task, allTasks: Task[]): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  // due_date >= created_at
  if (task.dueDate && task.createdAt) {
    if (task.dueDate < task.createdAt) {
      warnings.push({
        field: 'due_date',
        message: `due_date (${task.dueDate}) is before created_at (${task.createdAt})`,
        severity: 'warning',
      });
    }
  }

  // Parent task must exist in store
  if (task.parentId) {
    const parentExists = allTasks.some((t) => t.id === task.parentId);
    if (!parentExists) {
      warnings.push({
        field: 'parent',
        message: `Parent task "${task.parentId}" does not exist in the vault`,
        severity: 'warning',
      });
    }
  }

  // Archived tasks must be Done
  if (task.archived && task.status !== 'Done') {
    warnings.push({
      field: 'status',
      message: `Archived task "${task.id}" has status "${task.status}" — expected "Done"`,
      severity: 'warning',
    });
  }

  // Blocked flag should align with status
  if (task.blocked && task.status !== 'Blocked') {
    warnings.push({
      field: 'blocked',
      message: `Task "${task.id}" has blocked=true but status is "${task.status}" — expected "Blocked"`,
      severity: 'warning',
    });
  }

  // in_progress_since only when status is In Progress
  if (task.inProgressSince && task.status !== 'In Progress') {
    warnings.push({
      field: 'in_progress_since',
      message: `Task "${task.id}" has in_progress_since set but status is "${task.status}"`,
      severity: 'warning',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
